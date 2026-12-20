---
title: Circuit breakers
track: backend
section: 18-building-for-scale
group: Mitigation Strategies
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Circuit breakers

> **TL;DR:** A **circuit breaker** wraps calls to a remote dependency, tracks failures and slow responses, and **trips open** when error thresholds are crossed so subsequent calls fail fast instead of piling up behind timeouts. It runs as a three-state machine — **Closed** (normal traffic), **Open** (immediate rejection or fallback), and **Half-Open** (a few probe requests to test recovery). In production, circuit breakers work alongside strict **timeouts**, **retries with capped exponential backoff, jitter and a retry budget**, and **bulkheads** to stop one slow or broken dependency from triggering a cascading failure across the whole system.

## Why it matters

A dependency that crashes and returns `500` in 5 milliseconds is annoying; a dependency that *hangs* for 30 seconds before timing out can take down every service that calls it. While each outbound call waits, the caller holds onto an HTTP worker thread or goroutine, a socket, memory and sometimes a database connection. Incoming traffic keeps arriving, pools fill up, the caller itself starts timing out, and its own callers begin retrying — turning one degraded service into a **cascading failure** across the entire backend.

Adding naive retries makes the outage worse. If 1,000 failing requests immediately retry three times each, a struggling downstream service gets hit with 4,000 requests instead of 1,000 and can never recover.

In a mid-level backend interview, circuit breakers almost always appear as part of a reliability or system-design discussion: "walk through the Closed, Open and Half-Open states", "which errors should trip the breaker — should a `404` count?", "how do timeouts, retries with backoff/jitter and circuit breakers fit together, and which wraps which?", "what do you return when the circuit is open?", and "should breaker state live in memory per instance or in Redis?"

## How it works

### How cascading failures happen

Most outages grow through a **positive feedback loop**:

1. Downstream service B slows down (lock contention, garbage-collection pauses, overloaded database, or a bad deploy).
2. Upstream service A has loose or missing timeouts, so every request waits seconds for B while holding a worker and a connection pool slot.
3. Service A's own queues fill up; requests to A start timing out even on endpoints that barely need B.
4. Callers of A retry immediately, multiplying load on both A and B.
5. Even after the original glitch in B clears, the backlog and retry storm keep B pinned at 100% CPU until traffic is cut off.

Breaking that loop requires four controls working together — and the circuit breaker is the switch that cuts off traffic once a dependency is clearly unhealthy.

### The three states

Like an electrical breaker in a house, a software circuit breaker sits in front of a remote call and moves between three states:

| State | What happens to calls | What is measured | Transition out |
|---|---|---|---|
| **Closed** | Calls pass through normally | Failure rate, slow-call rate, and total call volume inside a rolling window | Trips to **Open** when volume ≥ minimum threshold *and* failure or slow-call rate ≥ trip threshold |
| **Open** | Calls fail immediately with a local error (e.g., `ErrOpenState`) or run a fallback — no network call is made | Only the open wait timer (`Timeout` / `waitDurationInOpenState`) | Moves to **Half-Open** once the open wait period expires |
| **Half-Open** | Only a small cap of probe calls (`MaxRequests`, e.g. 1–5) is allowed through; concurrent excess calls still fail fast | Outcome of the probe calls | Back to **Closed** if probes succeed; immediately back to **Open** if a probe fails |

Some libraries (such as Resilience4j) also expose operational override states:

- **Forced Open:** manually cut off a misbehaving dependency during an incident without redeploying.
- **Disabled / Metrics Only:** pass all traffic through while still recording failure rates — useful for tuning thresholds in production before enforcing trips.

### What should trip the breaker

Picking the wrong trip condition causes either false trips during quiet periods or breakers that stay closed while the site melts down.

- **Use a sliding window, not just consecutive failures.** A simple rule like "trip after 5 consecutive failures" is noisy on high-RPS services (a brief network blip can fail 5 simultaneous calls out of 5,000/sec) and blind to a 50% partial outage where successes and failures alternate (`fail, ok, fail, ok`). Production breakers evaluate a **count-based** sliding window (last `N` calls, e.g. 50–100) or **time-based** window (last `T` seconds, e.g. 30–60 s) and trip when the failure ratio exceeds a threshold (e.g. `>= 50%`).
- **Require a minimum call volume.** Without `minimumNumberOfCalls` (e.g. 20 calls in the window), a single failed request at 3 a.m. gives a 100% failure rate and trips the breaker.
- **Count slow calls, not only errors.** If your downstream returns `200 OK` after 4 seconds when normal latency is 50 ms, your worker pools will still saturate while the error rate stays at 0%. Either enforce a tight per-call timeout (so slow calls become timeout errors) or configure a **slow-call rate threshold** (e.g. trip if > 50% of calls take longer than 1.5 s).
- **Classify errors carefully.** Only failures that indicate the *dependency* is unhealthy should count toward tripping:

| Outcome | Count as breaker failure? | Why |
|---|---|---|
| Network error, DNS failure, TCP reset, connection refused | **Yes** | Dependency or path to it is unreachable |
| Request / read timeout | **Yes** | Dependency is overloaded or hung |
| HTTP `500`, `502`, `503`, `504` | **Yes** | Server-side failure or upstream overload |
| HTTP `429 Too Many Requests` | **Depends** | Count if the downstream is globally overloaded for your service; ignore or handle with backoff if it's per-end-user quota |
| HTTP `400`, `401`, `403`, `404`, `409`, `422` | **No** | Client or domain errors — the dependency is healthy; tripping on `404` lets one buggy client cut off all users |
| Caller-initiated cancellation (`context.Canceled`) | **No** | The browser or upstream caller closed the connection; the dependency did nothing wrong |

### Combining timeouts, retries, circuit breakers and bulkheads

No single pattern stops cascading failures on its own. Each layer covers a gap the others leave open:

| Control | Failure mode it solves | Where it runs | Key settings |
|---|---|---|---|
| **Timeout & deadline** | Individual hung sockets or stalled queries | Every outbound network/DB call | Connect timeout, per-attempt timeout, propagated request deadline |
| **Retry (backoff + jitter + budget)** | Brief transient blips (single packet drop, one pod restarting) | Caller, at *one* layer only | Max attempts (2–3), base/cap delay, jitter, retry budget (~10%) |
| **Circuit breaker** | Sustained downstream outage or severe slowdown | Caller (per dependency) | Sliding window, min volume, failure/slow-call threshold, open duration, half-open probes |
| **Bulkhead** | One slow dependency starving threads or connections needed by healthy ones | Caller (per dependency pool) | Dedicated HTTP transport/pool, semaphore or max in-flight concurrency |

#### 1. Timeouts and deadline propagation

Every cross-process call needs an explicit timeout — never rely on a library's infinite default. Split timeouts into two parts:

- **Connect / TLS handshake timeout** (short, e.g. 500 ms–2 s): catches unreachable hosts fast.
- **Per-attempt request timeout**: derive it from the downstream's real latency distribution (often near `p99` or `p99.9` plus a small margin). Too high wastes worker slots during an outage; too low creates false timeouts on normal tail latency and feeds unnecessary retries.

Across multiple hops (`Gateway → Order Service → Inventory Service`), use **deadline propagation**: pass the caller's remaining time budget (via Go's `context.Context` or gRPC deadlines) downstream. If the overall request only has 400 ms left, a downstream hop should never start a 3-second query whose answer nobody will live to read.

#### 2. Safe retries with backoff, jitter and budgets

Retries improve availability for brief, localized glitches, but unsafe retries cause **retry storms**:

- **Retry only transient errors and safe operations.** Retry timeouts, connection resets, `502`, `503` and `504` — never `400` or `422`. `GET`, `PUT` and `DELETE` are idempotent; `POST` mutations (charges, orders) must only be retried if the downstream enforces an **idempotency key**, because a timeout can happen *after* the server already committed the write.
- **Use capped exponential backoff.** Wait progressively longer between attempts (`base * 2^attempt`, capped at `maxDelay` so waits don't grow to minutes). Respect `Retry-After` if the server sends one.
- **Always add random jitter.** Without jitter, 2,000 clients that fail at `t = 0` all back off for 100 ms, 200 ms and 400 ms in lockstep, creating synchronized **thundering-herd** spikes that knock the recovering service back down. Common formulas:
  - *Full jitter:* `sleep = random(0, min(cap, base * 2^attempt))` — spreads load widest.
  - *Equal jitter:* `temp = min(cap, base * 2^attempt); sleep = temp/2 + random(0, temp/2)` — keeps a minimum floor while still breaking synchronization.
- **Enforce a retry budget and retry at one layer.** Cap individual requests to **2–3 total attempts**, and cap aggregate retries across a client to roughly **10% of normal traffic** (a retry budget) so a widespread outage adds at most ~1.1× load instead of 3×. Never enable retries at every layer of a call stack: 3 attempts across 3 hops multiplies one user request into `3 × 3 × 3 = 27` downstream calls.

#### 3. Wrapper order: how retries and circuit breakers compose

A classic interview question is *whether the retry loop wraps the circuit breaker, or the circuit breaker wraps the retry loop*:

```text
Caller → Retry loop (backoff + jitter + budget) → Circuit Breaker → Bulkhead → Per-attempt Timeout → Downstream
```

Putting the **retry loop outside the circuit breaker** (with the per-attempt timeout innermost) is the standard default:

1. Each individual attempt has its own bounded timeout and reports its own success or failure to the circuit breaker.
2. If the first attempt fails because of a one-off bad pod, the retry hits another pod and succeeds.
3. If the dependency is truly down, the failures quickly trip the breaker to **Open**.
4. On the next retry iteration, the breaker returns `ErrOpenState` immediately — and the retry loop treats `ErrOpenState` as **non-retryable**, aborting at once instead of wasting more attempts or sleeping through backoff.
5. An overall request deadline wraps the whole retry loop so total wait time never exceeds what the caller can afford.

If you mistakenly put retries *inside* the breaker, a single logical call can hide three failed attempts (slowing down trip detection) or keep hammering a broken dependency until all retries finish before the breaker even records one failure.

#### 4. Bulkheads for isolation

Named after watertight ship compartments, a **bulkhead** caps the resources (connection pool, semaphore, worker queue) any single dependency can consume. Even *before* a circuit breaker accumulates enough failures to trip, a bulkhead guarantees that a stalled recommendation service holding 20 slots cannot exhaust the 200 workers needed by checkout and authentication.

### What to do when the circuit is open (fallbacks)

Failing fast only helps if the caller handles `ErrOpenState` cleanly. The right fallback depends on how critical the dependency is:

- **Fail fast (`503 Service Unavailable`):** for core, non-negotiable writes like payment capture or inventory reservation. Never fabricate success or silently drop a financial action.
- **Serve stale cached data:** for read-heavy endpoints like product catalogs, pricing tiers or user profiles, return the last known good value from cache (flagged as stale if helpful).
- **Degrade gracefully with a safe default:** for optional enrichment (recommendations, avatar badges, loyalty points), omit the section or return an empty list so the main page still loads.
- **Defer asynchronously:** for side effects that don't block the user (confirmation emails, audit webhooks, analytics events), write to a transactional outbox or message queue and let workers retry later once the dependency recovers.

### Local vs distributed state, and proxy-level circuit breaking

**Per-instance (in-memory) is the default.** Each application pod maintains its own circuit breaker per downstream dependency:

- Zero extra network round trip on every call and no new single point of failure (if Redis breaks, your breakers still work).
- Natural staggering: pods reach the end of their open timers at slightly different times, avoiding a fleet-wide synchronized probe storm when the dependency comes back.
- Trade-off: if you run 100 pods at very low traffic (1 req/sec total), each pod takes a long time to collect enough failures to trip. Sharing breaker state in Redis only makes sense when per-pod traffic is tiny *and* every wasted call is unusually expensive.

**Application-level vs proxy / service-mesh circuit breaking (Envoy):**

| Aspect | Application-level breaker (`gobreaker`, Resilience4j) | Proxy / mesh level (Envoy) |
|---|---|---|
| **How it works** | Tracks error rate and slow-call rate per dependency (`Closed` / `Open` / `Half-Open`) | **Circuit breakers** cap `max_connections`, `max_pending_requests`, `max_requests` and `max_retries` (bulkhead + retry budget); **outlier detection** passively ejects individual failing upstream pods from the load-balancing pool |
| **Best at** | Domain-aware error classification (ignoring `4xx`), custom fallbacks (stale cache, empty defaults), per-operation isolation | Zero-code protection across polyglot services, removing one sick replica out of ten (outlier detection with `max_ejection_percent` so you never eject the whole cluster) |
| **Limitation** | Must be wired and tuned in every service's codebase | Doesn't know application-level fallbacks or business-error semantics inside `200` payloads |

In larger microservice fleets, teams often combine both: Envoy handles connection caps and single-pod **outlier detection**, while the application wraps critical dependencies with a lightweight breaker for **domain fallbacks**.

## In practice

### Go client: retry with jitter + circuit breaker + per-attempt timeout

This example wraps an outbound HTTP call using `github.com/sony/gobreaker/v2`, with `IsSuccessful` ignoring client `4xx` errors and caller cancellations, an explicit per-attempt timeout, and a retry loop that aborts immediately when the circuit opens:

```go
var (
	errTransient = errors.New("transient downstream failure")
	errClient    = errors.New("downstream rejected client request")
)

type RecommendationsClient struct {
	baseURL string
	http    *http.Client
	cb      *gobreaker.CircuitBreaker[[]string]
}

func NewRecommendationsClient(baseURL string, logger *slog.Logger) *RecommendationsClient {
	// Never use http.DefaultClient (it has no timeout).
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.MaxConnsPerHost = 32 // bulkhead: cap sockets to this dependency
	transport.ResponseHeaderTimeout = 800 * time.Millisecond

	cb := gobreaker.NewCircuitBreaker[[]string](gobreaker.Settings{
		Name:        "recommendations-api",
		MaxRequests: 3,                // allow 3 probe calls in half-open
		Interval:    30 * time.Second, // reset closed-state window counters
		Timeout:     15 * time.Second, // stay open before probing
		ReadyToTrip: func(c gobreaker.Counts) bool {
			return c.Requests >= 20 && float64(c.TotalFailures)/float64(c.Requests) >= 0.5
		},
		IsSuccessful: func(err error) bool {
			// Ignore 4xx client errors and caller cancellations so they never trip the breaker.
			return err == nil || errors.Is(err, errClient) || errors.Is(err, context.Canceled)
		},
		OnStateChange: func(name string, from, to gobreaker.State) {
			// Emit a metric and structured log on every transition.
			logger.Warn("circuit_breaker_transition", "breaker", name, "from", from.String(), "to", to.String())
		},
	})

	return &RecommendationsClient{
		baseURL: baseURL,
		http:    &http.Client{Transport: transport},
		cb:      cb,
	}
}

func (c *RecommendationsClient) Fetch(ctx context.Context, userID string) ([]string, error) {
	const (
		maxAttempts = 3
		baseDelay   = 50 * time.Millisecond
		maxDelay    = 500 * time.Millisecond
	)

	var lastErr error
	for attempt := 0; attempt < maxAttempts; attempt++ {
		items, err := c.cb.Execute(func() ([]string, error) {
			return c.callOnce(ctx, userID)
		})
		if err == nil {
			return items, nil
		}
		// Never retry when the circuit is open, half-open is saturated, or the error is 4xx.
		if errors.Is(err, gobreaker.ErrOpenState) || errors.Is(err, gobreaker.ErrTooManyRequests) {
			return []string{}, nil // graceful fallback for an optional widget
		}
		if !errors.Is(err, errTransient) {
			return nil, err
		}
		lastErr = err

		if attempt < maxAttempts-1 {
			// Capped exponential backoff with full jitter, respecting caller deadline.
			ceiling := min(maxDelay, baseDelay<<attempt)
			sleep := time.Duration(rand.Int64N(int64(ceiling) + 1))
			timer := time.NewTimer(sleep)
			select {
			case <-ctx.Done():
				timer.Stop()
				return nil, ctx.Err()
			case <-timer.C:
			}
		}
	}
	return nil, lastErr
}

func (c *RecommendationsClient) callOnce(ctx context.Context, userID string) ([]string, error) {
	attemptCtx, cancel := context.WithTimeout(ctx, 800*time.Millisecond)
	defer cancel()

	req, err := http.NewRequestWithContext(attemptCtx, http.MethodGet, c.baseURL+"/users/"+userID, nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http.Do(req)
	if err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err() // caller cancelled; don't blame downstream
		}
		return nil, fmt.Errorf("%w: %v", errTransient, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 500 {
		return nil, fmt.Errorf("%w: status %d", errTransient, resp.StatusCode)
	}
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("%w: status %d", errClient, resp.StatusCode)
	}

	var items []string
	if err := json.NewDecoder(resp.Body).Decode(&items); err != nil {
		return nil, fmt.Errorf("%w: decode: %v", errTransient, err)
	}
	return items, nil
}
```

Notice three deliberate details in that code:

1. **No `http.DefaultClient`:** Go's default HTTP client has no timeout at all and shares a global transport across every dependency. Giving each downstream its own transport with `MaxConnsPerHost` acts as a lightweight bulkhead.
2. **Distinguishing caller cancellation from attempt timeout:** checking `ctx.Err()` (the parent context) separately from `attemptCtx.Err()` ensures that an attempt timeout counts as a downstream failure, while a user closing their browser tab does not.
3. **Graceful fallback only where safe:** returning an empty slice works for optional recommendations; for a payment or inventory client, you would return an error (`503 Service Unavailable`) instead.

### Observability and testing

A circuit breaker you cannot see is a silent outage waiting to happen:

- **Metrics to expose:** current state gauge per breaker (`0 = closed, 1 = half_open, 2 = open`), counter of state transitions, counter of short-circuited (`ErrOpenState`) calls, and retry attempt counts.
- **Alerting:** alert on `circuit_breaker_state == open` sustained across pods (or sudden spikes in fallback/short-circuit rate) so an optional feature doesn't stay degraded unnoticed for days.
- **Safe rollout:** start a new breaker in dry-run / metrics-only mode to see how often it *would* have tripped on real traffic, then verify trip and recovery behavior in staging with fault injection (delaying or failing the downstream).

### Typical production defaults

| Setting | Typical starting default | Why |
|---|---|---|
| Per-attempt timeout | ~1.5–2× downstream `p99` (e.g. 500 ms–2 s for internal RPCs; 20–50 ms for cache) | Fails hung calls fast without falsely aborting normal tail latency |
| Retries | Max 2–3 total attempts, capped exponential backoff + full jitter, ~10% retry budget, single layer | Absorbs brief blips without multiplying load during an outage |
| Sliding window & min volume | Last 30–60 s (or 50–100 calls), `minimumNumberOfCalls` ≥ 20 | Avoids tripping on one noisy error during low traffic |
| Trip threshold | ≥ 50% failure rate (or slow-call rate above latency threshold) | Catches real degradation while tolerating isolated errors |
| Open duration (`Timeout`) | 15–30 s (optionally with slight jitter or exponential growth if probes keep failing) | Gives the dependency time to recover or shed backlog |
| Half-open probes | 1–5 concurrent requests | Confirms recovery without flooding a freshly restarted service |
| Scope | One in-memory breaker per downstream dependency (or per critical operation) | Isolates blast radius with zero network overhead |
| Bulkhead | Dedicated transport / `MaxConnsPerHost` or semaphore per dependency | Prevents one slow dependency from starving healthy ones before the breaker trips |

## Pitfalls

- **Tripping on `4xx` errors or caller cancellations.** Counting `400`/`404` responses or `context.Canceled` as downstream failures lets one buggy client or impatient browser trip the breaker and take down the dependency for everyone.
- **Using a circuit breaker without tight timeouts.** If your HTTP client waits 60 seconds (or forever, like Go's `http.DefaultClient`), worker pools exhaust long before enough timeouts finish to trip the breaker.
- **Retrying `ErrOpenState` or retrying across multiple layers.** Retrying a short-circuited call burns latency for nothing; enabling 3 retries at the gateway, service A and service B turns one failure into `3 × 3 × 3 = 27` attempts.
- **Retrying non-idempotent writes without an idempotency key.** A timeout can happen after the downstream committed a payment or created an order; blindly retrying charges the customer twice.
- **Synchronized retries without jitter.** Fixed exponential delays (`100 ms, 200 ms, 400 ms`) align thousands of clients into repeating traffic waves that keep a recovering dependency overloaded.
- **Tripping on tiny sample sizes.** Without `minimumNumberOfCalls`, 1 failed call out of 1 at 4 a.m. gives a 100% error rate and opens the circuit unnecessarily.
- **Sharing one breaker across unrelated dependencies or routes.** Putting payments and recommendations behind the same breaker means a broken recommendations service takes down checkout.
- **Ignoring slow calls.** A downstream returning `200 OK` after 8 seconds keeps the error rate at 0% while silently exhausting every worker thread. Cap slow calls with tight timeouts or a slow-call threshold.
- **Flooding half-open recovery.** Letting all waiting traffic rush through the moment the open timer expires immediately crashes a barely recovered service; cap half-open traffic to a few probes.
- **Silent, unmonitored fallbacks.** Returning an empty list or stale cache without metrics and alerts hides a broken dependency until users notice missing or outdated data.

## Self-check

1. Downstream service B starts hanging for 10 seconds on every call instead of returning `500` in 5 ms. Why is this *more* dangerous for upstream service A, and how do timeouts, circuit breakers and bulkheads work together to stop the cascade?
2. Walk through the **Closed → Open → Half-Open** state machine of a circuit breaker. Why do you need `minimumNumberOfCalls` in Closed and a small `MaxRequests` cap in Half-Open?
3. Your breaker wraps an outbound user-profile API and treats every non-nil Go error as a failure. One day, a buggy mobile release starts requesting invalid user IDs (`404 Not Found`), and suddenly *valid* users start getting circuit-breaker errors. What went wrong, and how do you fix it?
4. When combining **retries** and a **circuit breaker**, which should wrap which? What happens if you nest them the wrong way round, and why must you never retry `ErrOpenState`?
5. A call chain runs `API Gateway → Order Service → Payment Service → Card Processor`, and each hop is configured with "up to 3 attempts on timeout". How many calls can one slow user request trigger at the card processor, and what three rules stop retry storms?
6. Compare **exponential backoff**, **jitter** and a **retry budget**. What failure mode does each one prevent?
7. When a circuit opens, pick the right fallback for each of these three dependencies and explain why: (a) product recommendations widget, (b) Redis read cache in front of PostgreSQL, and (c) payment gateway charge during checkout.
8. You run 25 stateless API replicas behind a load balancer. Should each replica keep its own in-memory circuit breaker or share one breaker in Redis? What trade-offs decide the answer?
9. One replica out of 10 in a downstream service has a bad deploy and returns `500` on every request while the other 9 replicas are healthy. What happens with an application-level circuit breaker versus proxy-level **outlier detection** (like Envoy)?
10. A downstream service normally has `p50 = 40 ms` and `p99 = 350 ms`. A teammate sets the client timeout to `200 ms`, configures 5 immediate retries, and trips the breaker after 2 consecutive failures. Spot three problems with those settings and propose better ones.

<details>
<summary>Answers</summary>

1. A fast `500` frees the caller's goroutine/thread and socket in 5 ms; a 10-second hang holds those resources open while new requests keep arriving, exhausting worker pools and connection pools until service A stops responding on *all* endpoints and cascades failures upstream. **Timeouts** cap how long any single call can block, **bulkheads** isolate B's sockets/concurrency so it can't starve other dependencies before the breaker trips, and the **circuit breaker** trips open once timeouts climb so subsequent calls fail in microseconds and give B room to recover.
2. In **Closed**, calls pass through and failures/slow calls are counted over a rolling window; if call volume ≥ `minimumNumberOfCalls` and failure rate crosses the threshold, it moves to **Open**. In **Open**, calls fail fast locally (or run a fallback) with zero network traffic until the open timer expires, moving to **Half-Open**. In **Half-Open**, a small cap (`MaxRequests`, e.g. 1–5) of probe requests tests recovery; if they succeed, it closes, and if they fail, it reopens. `minimumNumberOfCalls` prevents tripping on a single error during low traffic, and capping `MaxRequests` in half-open prevents a full traffic surge from immediately re-crashing a barely recovered service.
3. HTTP `404` is a client/domain error — the user-profile service is healthy and answering normally. Counting `4xx` responses (or caller-initiated `context.Canceled`) as breaker failures let the buggy client trip the breaker for everyone. Fix it by classifying errors in `IsSuccessful` (or equivalent): only network errors, timeouts and `5xx` count as dependency failures; `4xx` errors and caller cancellations return to the caller without counting toward the failure threshold.
4. Put **retries outside the circuit breaker**, with the **per-attempt timeout inside** (`Retry → Circuit Breaker → Per-attempt Timeout`). That way each attempt is bounded and counted individually by the breaker, and as soon as the breaker trips open, the retry loop sees `ErrOpenState` and aborts immediately. Putting retries *inside* the breaker hides multiple failing attempts inside one breaker call (delaying trips and keeping traffic hitting the dead service). Retrying `ErrOpenState` is pointless because the circuit is guaranteed to stay open for the entire wait duration; retrying just adds useless latency.
5. Up to `3 × 3 × 3 = 27` calls (or `81` if the mobile client also retries 3 times). Three rules to stop retry storms: (1) **retry at only one layer** (typically closest to the edge or where idempotency is controlled) and propagate deadlines down; (2) use **capped exponential backoff with random jitter** and only retry transient errors on idempotent operations (or with an `Idempotency-Key`); (3) cap attempts (2–3 max) and enforce a **per-client retry budget** (~10% of total traffic).
6. **Exponential backoff** spaces out retries so a single failing client stops hammering an overloaded server every millisecond. **Jitter** adds randomness to break synchronization across *thousands* of clients that failed at the same moment, preventing repeating thundering-herd spikes. A **retry budget** caps the *aggregate* ratio of retries across all requests (e.g. ≤ 10% of normal traffic) so even well-jittered retries can't multiply load by 3× during a widespread outage.
7. (a) **Graceful degradation:** return an empty recommendations list so the product page still renders cleanly. (b) **Fallback to the database (carefully):** fail open to PostgreSQL while the cache breaker is open, paired with a concurrency/rate limit so the sudden cache-miss surge doesn't crush the database. (c) **Fail fast (`503`):** never fake a successful payment or silently drop it; fail fast with a clear retryable error (or let the user retry with an idempotency key once the gateway recovers).
8. Default to **in-memory per-instance** breakers. They add zero network latency, don't introduce a Redis SPOF into the failure-handling path, and naturally stagger half-open probes across pods. The trade-off is that at very low traffic across many pods, each pod sees fewer samples and trips slower; shared state in Redis is only worth considering when per-pod traffic is tiny and each failing call is very costly.
9. With an application-level breaker looking at the whole dependency, only ~10% of requests hit the bad replica — below a 50% failure threshold — so the breaker stays closed and 10% of users keep seeing errors. **Outlier detection** (passive health checking in Envoy) tracks error streaks or success rate *per upstream host*, ejects that single sick replica from the load-balancing pool (subject to `max_ejection_percent` so a cluster-wide issue doesn't eject every host), and re-tests it later — eliminating the 10% errors immediately.
10. Three problems: (1) A `200 ms` timeout is below the service's normal `p99` (`350 ms`), so it will falsely abort healthy slow requests and manufacture failures; raise it to ~`700–1000 ms` (above `p99`). (2) Five **immediate** retries create up to a 6× synchronized traffic spike with zero pause; reduce to 2–3 total attempts with capped exponential backoff, random jitter and a retry budget. (3) Tripping after 2 consecutive failures is hair-trigger sensitive under normal concurrency; switch to a sliding window with `minimumNumberOfCalls` (e.g. 20+) and a percentage failure threshold (e.g. 50%).

</details>

## Related

- [Throttling and rate limiting](throttling-and-rate-limiting.md): capping request rates per client, concurrency limits, `429` / `Retry-After` headers and preventing retry storms.
- [Observability: instrumentation, monitoring and telemetry](observability.md): tracking breaker state gauges, transition counts, tail latency and traces to tune timeouts and catch open circuits.
- [Caching basics](../04-caching/caching-basics.md): pairing short cache timeouts and circuit breakers with DB fallback and concurrency limits during cache outages.
- [REST](../02-apis/rest.md): idempotency keys for safe retries on `POST`, `503 Service Unavailable`, `Retry-After` and `202 Accepted` async fallbacks.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): decoupling synchronous calls with queues and transactional outboxes when downstream services are unavailable.
- Graceful degradation (this section, not written yet): designing reduced responses and feature fallbacks when a dependency's circuit is open.
- Backpressure and load shifting (this section, not written yet): shedding load and slowing producers when downstream capacity saturates.
- Service mesh (section 13, not written yet): moving connection limits, retries, timeouts and outlier detection into sidecar proxies like Envoy.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): why network calls between services turn local slowdowns into cascading failures.
- Database failure modes (section 09, not written yet): handling database timeouts, connection pool exhaustion and failover.
- [Rate limiter](../../system-design/02-building-blocks/rate-limiter.md): failing fast when the limiter's counter store is slow.
- [Networking, OS and production reliability](../19-interview-questions/networking-os-and-production-reliability.md): senior interview questions on cascading failures, wrapper ordering and graceful shutdown.

## References

- [CircuitBreaker (Martin Fowler)](https://martinfowler.com/bliki/CircuitBreaker.html): the classic overview of the Closed, Open and Half-Open state machine, monitoring and fallbacks.
- [Timeouts, retries, and backoff with jitter (Amazon Builders' Library)](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): setting timeouts from latency percentiles, retry amplification across layers, capped exponential backoff and jitter.
- [Addressing Cascading Failures (Google SRE Book, Chapter 22)](https://sre.google/sre-book/addressing-cascading-failures/): positive feedback loops, deadline propagation, retry storms and breaking active cascades.
- [Handling Overload (Google SRE Book, Chapter 21)](https://sre.google/sre-book/handling-overload/): per-request retry limits, 10% per-client retry budgets and adaptive client-side throttling.
- [Circuit Breaker pattern (Microsoft Azure Architecture Center)](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker): combining circuit breakers with retries, bulkheads and fallback strategies.
- [github.com/sony/gobreaker/v2 (Go package documentation)](https://pkg.go.dev/github.com/sony/gobreaker/v2): Go's generic circuit breaker (`CircuitBreaker[T]`, `Settings`, `ReadyToTrip`, `IsSuccessful`, `OnStateChange`).
- [CircuitBreaker (Resilience4j documentation)](https://resilience4j.readme.io/docs/circuitbreaker): count-based and time-based sliding windows, failure-rate and slow-call thresholds, and operational override states.
- [Circuit breaking](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking) and [Outlier detection (Envoy Proxy documentation)](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/outlier): proxy-level connection/concurrency caps, retry budgets and passive per-host ejection (`max_ejection_percent`).
