---
title: Throttling and rate limiting
track: backend
section: 18-building-for-scale
group: Mitigation Strategies
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Throttling and rate limiting

> **TL;DR:** **Rate limiting** caps how many requests a client, user, API key or IP can make in a time window and usually rejects excess calls with `429 Too Many Requests`. **Throttling** is the broader practice of controlling traffic speed — delaying, queuing, shaping or rejecting requests — so spikes, buggy retry loops or abusive clients don't exhaust shared capacity. In production, most backends pair a **token bucket** or **sliding window counter** at the edge and in application middleware (backed by atomic **Redis Lua scripts** across replicas) with **concurrency limits**, clear `Retry-After` / `RateLimit` headers, and **load shedding** when the whole service nears saturation.

## Why it matters

A single misbehaving integration stuck in a tight retry loop, one noisy enterprise tenant running a bulk export, or a credential-stuffing bot can fill up database connection pools, saturate CPU, or burn through paid third-party API quotas — taking the service down for everyone else. Autoscaling reacts in tens of seconds or minutes; a traffic spike arrives in milliseconds.

In a mid-level backend interview, throttling and rate limiting show up both as standalone system-design prompts and inside reliability or API design questions: "design a distributed rate limiter across 20 API instances", "compare token bucket, leaky bucket, fixed window and sliding window", "how do you avoid race conditions in Redis?", "what happens if the rate-limit store goes down — fail open or fail closed?", and "how do you prevent a retry storm after returning `429`?"

## How it works

### Four related controls that get mixed up

Engineers often say "rate limiting" to mean any traffic cap, but interviews expect you to distinguish four controls that protect against different failure modes:

| Control | What it caps | Scope | Typical HTTP response | Main job |
|---|---|---|---|---|
| **Rate limiting** | Requests per time window (e.g., 100 req/min) | Per client, user, tenant, API key or IP | `429 Too Many Requests` | Enforce fairness, plan quotas and abuse protection |
| **Throttling** | Traffic speed or throughput (by delaying, queuing or rejecting) | Per client, route or background worker | Delayed `200`, or `429` | Smooth bursts so downstream systems receive a steady pace |
| **Concurrency limiting** | Simultaneous *in-flight* requests (e.g., max 5 at once) | Per tenant, user or expensive endpoint | `429` or `503` | Protect thread pools and DB connections from slow, heavy calls |
| **Load shedding** | Total work accepted when the *server itself* is overloaded | Fleet-wide, often by request priority | `503 Service Unavailable` | Drop non-critical traffic early so core traffic stays up |

A request-rate limit alone is not enough for slow endpoints: if `POST /reports/export` takes 15 seconds and holds a database connection, just 10 requests per second from one tenant creates 150 concurrent heavy queries. Pairing a **rate limit** with a **concurrency limit** (and **load shedding** when overall saturation climbs) closes that gap.

### The five core algorithms

Every rate limiter trades off **burst handling**, **accuracy**, **memory per key** and **implementation complexity**.

| Algorithm | How it works | Burst handling | Memory per key | Main trade-off |
|---|---|---|---|---|
| **Fixed window counter** | Count requests inside aligned time buckets (e.g., `12:00`–`12:01`) | Allows up to **2×** limit across a window boundary | `O(1)` (1 integer) | Boundary spike lets double the rate through |
| **Sliding window log** | Store every request timestamp; drop timestamps older than `now - window` and count the rest | Strict — never exceeds limit in any rolling window | `O(N)` (all timestamps in window) | High memory and write cost for high-RPS clients |
| **Sliding window counter** | Keep previous and current window counts; estimate rolling count with a weighted sum | Smooths boundary spikes closely | `O(1)` (2 integers) | Slight approximation (assumes even distribution in the previous window) |
| **Token bucket** | Bucket holds up to `burst` tokens and refills at `rate`/sec; each request takes 1 (or `cost`) tokens | Allows controlled bursts up to bucket capacity, enforces steady long-term average | `O(1)` (tokens + last refill time) | Needs tuning of both `rate` and `burst` |
| **Leaky bucket (queue / GCRA)** | Requests enter a fixed-size queue and drain at a constant rate; overflow is dropped | Smooths bursts into a flat output rate | `O(1)` (queue level + last leak time, or 1 timestamp in GCRA) | Queuing adds latency; bursts wait instead of finishing right away |

How each one behaves in detail:

1. **Fixed window counter:** key by `rl:{client}:{floor(now / window)}`. Increment the counter and reject if it exceeds the limit. Simple and fast, but if a client allows 100 req/min and sends 100 requests at `12:00:59` and 100 more at `12:01:00`, **200 requests hit the backend in two seconds**.
2. **Sliding window log:** store each request's timestamp (and a unique ID) in a sorted set. On every request, remove entries with `timestamp <= now - window`, check the remaining count, and add the current request if under the cap. Exact, but storing 10,000 timestamps per user per minute burns memory fast.
3. **Sliding window counter:** keeps only the current window's count and the previous window's count. If the window is 60 seconds and we are 15 seconds (25%) into the current window, the estimated count is `prev_count × 0.75 + curr_count`. Uses two integers per key and eliminates almost all of the fixed-window boundary burst.
4. **Token bucket:** starts full with `capacity` tokens. On each request, compute `elapsed = now - last_refill`, add `elapsed × refill_rate` (capped at `capacity`), and if `tokens >= cost`, subtract `cost` and allow; otherwise reject (or wait). Because you can compute the refill on demand from two numbers (`tokens`, `last_refill`), **no background timer is needed**. This is the default choice for most public APIs because real users naturally send small bursts (a page load firing 8 requests at once) followed by idle time.
5. **Leaky bucket and GCRA:** the classic leaky bucket queues requests and processes them at a strict constant interval, protecting fragile downstream services that cannot tolerate spikes. **GCRA (Generic Cell Rate Algorithm)** is a mathematically equivalent, memory-minimal formulation used in high-performance proxies and Redis modules: it tracks a single timestamp per key — the *theoretical arrival time* (`TAT`) — and allows a burst up to a tolerance window without storing a queue or even a separate token count.

### What to limit on (choosing the key)

Picking the right identifier matters as much as picking the algorithm:

- **Client IP address:** works before authentication (`/login`, `/signup`, public read endpoints), so it stops anonymous floods and scrapers. Its weakness is **shared IPs** (corporate offices, universities and mobile carriers behind NAT put hundreds of legitimate users on one IP) and **distributed botnets** (attackers rotate across thousands of IPs).
- **Authenticated user ID, API key or tenant ID:** the standard key for authenticated APIs. It is fair across shared networks and lets you apply different limits per billing tier (e.g., Free: 60 req/min, Pro: 600 req/min).
- **Composite keys (`tenant_id + route`, or `ip + account_email`):** prevents a client hitting one noisy endpoint from starving its own calls to other endpoints, and on login routes limits both *one IP trying many accounts* and *many IPs trying one account* (credential stuffing).
- **Cost-weighted limits:** when requests have wildly different costs — a GraphQL query with nested joins, a bulk endpoint, or an LLM API charged by tokens — deduct `cost` tokens instead of `1` from the bucket (for example, `GET /items/1` costs 1 token, `POST /exports` costs 25 tokens).

### Where to enforce limits

Production backends rarely put rate limiting in just one layer:

1. **Edge / CDN / WAF:** drops volumetric floods and obvious bad IPs before traffic reaches your VPC or load balancers. Cheap and fast, but only sees IP, path and headers.
2. **API gateway / reverse proxy (NGINX, Envoy, Kong):** enforces coarse per-IP, per-route and per-API-key limits consistently across all backend services without repeating code in every microservice.
3. **Application middleware:** enforces domain-aware limits that the gateway doesn't know — tenant plan tiers from your database/token, cost-weighted mutations, per-account login throttling, and per-tenant concurrency limits on heavy handlers.

### Single-node vs distributed rate limiting

On a single server, an in-memory token bucket (like Go's `golang.org/x/time/rate`) takes nanoseconds and needs no external dependency.

Once you run `N` stateless replicas behind a load balancer, in-memory limiters stop enforcing a true global cap:

- If each of 10 pods enforces `100 req/min` locally, a client spread across pods gets up to `1,000 req/min`.
- Dividing the limit by `N` (`10 req/min` per pod) breaks under uneven load balancing, sticky connections, or autoscaling events.

To enforce a shared limit across pods, store limiter state in a fast shared store — usually **Redis**:

1. **Keep the check-and-update atomic.** Reading the counter in application code, checking `count < limit`, and then calling `INCR` has a classic check-then-act race condition: ten concurrent requests all read `99` and all pass. Run the entire check, update and TTL refresh inside a single **Redis Lua script** (cached with `EVALSHA`), because Redis executes a Lua script atomically without interleaving other commands.
2. **Use Redis's clock, not app server clocks.** Call `redis.call('TIME')` inside the Lua script so clock drift across API pods never skews window boundaries or token refills.
3. **Always set a TTL.** Attach `EXPIRE` / `PEXPIRE` on every write so idle client keys expire automatically instead of filling Redis memory.
4. **Shard cleanly with Redis Cluster.** If a Lua script touches multiple keys (like `prev_window` and `curr_window` in a sliding window counter), wrap the client identifier in a **hash tag** — `rl:{tenant_42}:1733673600` — so Redis hashes both keys to the same slot.
5. **Reducing Redis round trips at extreme scale:** a centralized Redis check adds ~0.5–1 ms per request. At very high RPS, services sometimes let each pod borrow small **token batches** from Redis (e.g., claim 20 tokens at once and serve them locally) or use sticky routing by tenant key, trading a small margin of accuracy for much lower Redis load.

#### Fail open vs fail closed

Every interviewer asks: *what happens if Redis times out or goes down?*

- **Fail open (allow traffic through):** set a strict short timeout on the limiter call (e.g., 30–100 ms). If Redis fails, log/metric the error, allow the request, and optionally fall back to a coarse local in-memory limiter so pods still protect themselves from collapse. **Use for general user-facing APIs**, where a Redis outage should not take the entire product offline.
- **Fail closed (reject with `503 Service Unavailable`):** block the request whenever the limiter cannot verify quota. **Use for security-sensitive or high-cost endpoints** — login, OTP verification, password reset, SMS sending, or paid third-party API proxies — where turning off limits invites brute-force attacks or runaway bills.

### HTTP responses and preventing retry storms

A rate limiter is only half the contract; the response tells clients how to back off without hammering the server harder.

- **Status code:** return **`429 Too Many Requests`** (RFC 6585) when a client exceeds *its* rate limit, and **`503 Service Unavailable`** when the server is shedding load globally. `429` responses must not be cached by shared caches.
- **`Retry-After` header (RFC 9110):** tells the client how many seconds to wait (`Retry-After: 12`) or gives an HTTP-date timestamp.
- **Quota headers:** many APIs still emit legacy `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers. The emerging IETF standard (`draft-ietf-httpapi-ratelimit-headers`) replaces them with two structured headers using relative delta-seconds (avoiding client/server clock skew):
  ```http
  HTTP/1.1 429 Too Many Requests
  Retry-After: 12
  RateLimit-Policy: "default";q=100;w=60
  RateLimit: "default";r=0;t=12
  Content-Type: application/problem+json
  ```
- **Client-side backoff with jitter:** well-behaved clients respect `Retry-After` (if present), otherwise wait with **exponential backoff plus random jitter** (`min(cap, base * 2^attempt) * random(0.5, 1.0)`), and enforce a **max retry count** or **retry budget** (e.g., retries never exceed 10% of total traffic). Without jitter, thousands of clients rejected at `t = 0` with `Retry-After: 10` all retry together at `t = 10`, creating a **thundering herd** (retry storm) that re-triggers overload. On the server side, you can also add small random jitter to `Retry-After` values during widespread throttling.

## In practice

### Atomic token bucket in Redis (Lua)

Running the token bucket inside a single Lua script eliminates race conditions, uses Redis's own clock, and cleans up idle keys automatically:

```lua
-- KEYS[1]: bucket key, e.g. "rl:{tenant:42}:api"
-- ARGV[1]: capacity (burst)
-- ARGV[2]: refill_rate (tokens per second)
-- ARGV[3]: cost (tokens for this request, usually 1)

local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local rate = tonumber(ARGV[2])
local cost = tonumber(ARGV[3])

-- Use Redis server time to avoid clock skew across API replicas.
local t = redis.call("TIME")
local now_ms = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)

local data = redis.call("HMGET", key, "tokens", "ts")
local tokens = tonumber(data[1])
local last_ms = tonumber(data[2])

if tokens == nil then
  tokens = capacity
  last_ms = now_ms
else
  local elapsed_sec = math.max(0, (now_ms - last_ms) / 1000)
  tokens = math.min(capacity, tokens + elapsed_sec * rate)
end

local allowed = 0
local retry_after_ms = 0

if tokens >= cost then
  tokens = tokens - cost
  allowed = 1
else
  retry_after_ms = math.ceil(((cost - tokens) / rate) * 1000)
end

-- Expire the key shortly after the bucket would be full again.
local ttl_ms = math.ceil((capacity / rate) * 1000) * 2
redis.call("HSET", key, "tokens", tokens, "ts", now_ms)
redis.call("PEXPIRE", key, ttl_ms)

return {allowed, math.floor(tokens), retry_after_ms}
```

### Go HTTP rate-limit middleware with fail-open fallback

This middleware checks Redis with a tight timeout, sets standard headers on every response, and fails open (or closed when configured for sensitive routes) if Redis is unavailable:

```go
type LimitResult struct {
	Allowed      bool
	Remaining    int64
	RetryAfterMs int64
}

type Limiter interface {
	Allow(ctx context.Context, key string, capacity int, ratePerSec float64, cost int) (LimitResult, error)
}

func RateLimitMiddleware(lim Limiter, policy string, capacity int, ratePerSec float64, failClosed bool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Prefer authenticated tenant/user ID; fall back to trusted client IP.
			key := "rl:{" + clientKey(r) + "}:" + policy

			checkCtx, cancel := context.WithTimeout(r.Context(), 50*time.Millisecond)
			res, err := lim.Allow(checkCtx, key, capacity, ratePerSec, 1)
			cancel()

			if err != nil {
				// Record a metric and log the limiter outage.
				if failClosed {
					http.Error(w, "service unavailable", http.StatusServiceUnavailable)
					return
				}
				next.ServeHTTP(w, r) // fail open for non-critical routes
				return
			}

			resetSec := int64(math.Ceil(float64(res.RetryAfterMs) / 1000.0))
			w.Header().Set("RateLimit-Policy", fmt.Sprintf("%q;q=%d;w=%d", policy, capacity, int(float64(capacity)/ratePerSec)))
			w.Header().Set("RateLimit", fmt.Sprintf("%q;r=%d;t=%d", policy, res.Remaining, resetSec))

			if !res.Allowed {
				if resetSec < 1 {
					resetSec = 1
				}
				w.Header().Set("Retry-After", strconv.FormatInt(resetSec, 10))
				http.Error(w, "too many requests", http.StatusTooManyRequests)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
```

For single-process worker pacing (for example, calling a rate-limited third-party API from a background worker), Go's `golang.org/x/time/rate` gives you a built-in token bucket: use `limiter.Allow()` when you want to reject immediately, and `limiter.Wait(ctx)` when you want workers to pace themselves smoothly.

### Edge throttling with NGINX

At the reverse proxy layer, NGINX's `ngx_http_limit_req_module` implements a leaky bucket per key to absorb bursts or drop floods before they hit your application servers:

```nginx
# 10 MB shared memory tracks ~160,000 binary IPv4 addresses; steady rate 10 req/s.
limit_req_zone $binary_remote_addr zone=api_ip:10m rate=10r/s;

server {
    location /api/ {
        # Allow a burst of 20 requests immediately (nodelay), reject excess with 429.
        limit_req zone=api_ip burst=20 nodelay;
        limit_req_status 429; # NGINX defaults to 503 unless overridden
        proxy_pass http://backend_pool;
    }
}
```

Without `nodelay`, NGINX queues burst requests and releases them at a strict `10r/s` pace (smoothing downstream load at the cost of added latency). With `nodelay`, burst requests run right away while still occupying slots in the bucket until they drain.

### Typical production defaults

| Setting | Common default | Why |
|---|---|---|
| Algorithm | Token bucket (or sliding window counter) | Handles normal bursts cleanly with `O(1)` memory per key |
| Key | `tenant_id` / `user_id` for authed routes; trusted client IP + account key for auth routes | Fair behind shared NAT; stops both IP floods and targeted account abuse |
| Store & atomicity | Redis with cached Lua scripts (`EVALSHA`) and `redis.call('TIME')` | Consistent across pods, race-free and immune to pod clock skew |
| Limiter timeout | 30–100 ms | A slow Redis node must not stall every API request |
| Failure mode | Fail open + local fallback limiter on normal APIs; fail closed on login/OTP/paid actions | Balances availability against security and cost |
| Rejection status & headers | `429 Too Many Requests` + `Retry-After` + `RateLimit` / `RateLimit-Policy` | Clear contract for clients; never cached by proxies |
| Client retry policy | Respect `Retry-After`, else exponential backoff + full/equal jitter + max attempts | Avoids synchronized retry storms |

## Pitfalls

- **Fixed-window boundary spikes.** A `100 req/min` fixed window lets 200 requests through in two seconds right across the minute rollover. Use a token bucket or sliding window counter when bursts matter.
- **Non-atomic Redis read-then-write.** Doing `GET`, checking `< limit` in application code, and then calling `INCR` lets concurrent requests race past the quota. Always execute the check and update atomically in a Lua script.
- **Trusting raw `X-Forwarded-For` headers.** Anyone can send `X-Forwarded-For: 203.0.113.99` with a random IP on every request and bypass IP rate limits completely. Configure your web server or framework with your trusted proxy CIDRs and read only the client IP appended by your edge load balancer.
- **Limiting only by IP on authenticated APIs.** Blocking an IP locks out an entire office or mobile carrier behind NAT while barely slowing down a botnet with thousands of IPs. Key authenticated routes by user, API key or tenant.
- **Leaking memory in limiter maps or Redis.** An in-memory `map[string]*rate.Limiter` keyed by IP without TTL/LRU eviction grows until the pod OOMs under a bot scan; Redis keys written without `EXPIRE` do the same.
- **Skipping concurrency limits on slow endpoints.** A tenant sending only 5 req/s to a 10-second report query still holds 50 simultaneous workers and DB connections. Cap concurrent in-flight requests alongside request rate.
- **Synchronized retries without jitter.** Returning the exact same `Retry-After: 10` to thousands of clients — or retrying on fixed intervals (`1s, 2s, 4s`) without randomness — causes repeating traffic waves that keep the system overloaded.
- **Failing open on auth or costly endpoints.** Letting Redis timeouts bypass rate limits on `/login`, `/otp/verify` or SMS/LLM endpoints turns a cache hiccup into a brute-force window or a surprise bill.
- **Using app-server timestamps in distributed Redis scripts.** Even a few hundred milliseconds of clock skew across pods causes inconsistent token refills and premature rejections; always read time from Redis (`TIME`).

## Self-check

1. How do **rate limiting**, **throttling**, **concurrency limiting** and **load shedding** differ? Give one concrete scenario where each is the right tool.
2. Your API has a fixed-window limit of 100 requests per minute, yet monitoring shows one client landed 195 requests in 2 seconds. How did that happen, and how do sliding window counter and token bucket each fix it?
3. Compare **token bucket** and **leaky bucket**. When would you prefer one over the other?
4. A teammate implements a distributed Redis rate limiter in Go: `n, _ := rdb.Get(ctx, key).Int(); if n < limit { rdb.Incr(ctx, key); rdb.Expire(ctx, key, time.Minute) }`. Spot at least three bugs in that approach and fix them.
5. You run 12 stateless Go API replicas behind a load balancer and need a 100 req/min per-tenant limit. Why isn't an in-memory `golang.org/x/time/rate` limiter on each pod enough, and how would you architect it instead?
6. The Redis cluster backing your rate limiter becomes unreachable. Should your middleware fail open or fail closed on `GET /api/v1/catalog`? What about `POST /api/v1/auth/verify-otp`? How can you stay safe if you fail open?
7. Two bug reports arrive on the same day: (a) 150 employees at a customer's office all got `429` at once even though each person barely used the app, and (b) a scraper is bypassing your per-IP rate limit without changing servers. What caused each, and how do you fix both?
8. `POST /api/v1/exports` is capped at 10 req/min per tenant, yet one tenant's requests still exhaust your database connection pool. Why, and what limit do you add?
9. During a brief traffic spike, your gateway returns `429` with `Retry-After: 15` to 4,000 clients. Exactly 15 seconds later, the cluster collapses again. What happened, and how do both client and server prevent it?

<details>
<summary>Answers</summary>

1. **Rate limiting** caps requests per time window per client (`429`) — e.g., 100 req/min per API key to keep tenants fair. **Throttling** controls traffic speed by slowing/queuing or capping throughput — e.g., pacing a background sync worker to 20 calls/sec so it doesn't overwhelm a partner API. **Concurrency limiting** caps simultaneous in-flight requests — e.g., max 3 active PDF exports per tenant so slow requests don't exhaust DB connections. **Load shedding** drops low-priority traffic (`503`) based on server saturation regardless of per-client quota — e.g., dropping recommendation widgets during a flash sale so checkout stays up.
2. The client sent ~100 requests at the very end of window 1 (e.g., `12:00:59`) and ~95 more at the very start of window 2 (`12:01:00`). Both windows stayed under 100, but 195 requests arrived within two seconds. A **sliding window counter** weights the previous window's count (`~98%` of 100) into the new window's check, rejecting the second burst immediately. A **token bucket** caps any instant burst to the bucket's configured `capacity` and refills steadily at `rate` tokens/sec, so a client cannot double its burst across a clock boundary.
3. A **token bucket** lets a client spend accumulated tokens in a short burst (up to `capacity`) while enforcing a steady long-term average rate — ideal for interactive APIs where legitimate traffic is naturally bursty. A **leaky bucket** queues requests and drains them at a strictly uniform rate, smoothing spikes into a flat outflow — ideal in front of a fragile downstream service or database that cannot handle bursts, at the cost of queuing delay (or immediate drops when the queue is full).
4. Three bugs: (1) **Race condition** — `Get` and `Incr` are separate commands, so concurrent requests read the same `n < limit` and all slip through; (2) **Crash/TTL bug** — if the process crashes between `Incr` and `Expire`, the key lives forever in Redis; (3) **Resetting TTL on every request** — calling `Expire` on every increment keeps pushing the window forward instead of expiring at the end of the fixed window (or, if fixed-window boundary bursts matter, the algorithm itself is weak). Fix: run a **single Redis Lua script** (token bucket or sliding window counter) that reads Redis `TIME`, checks, updates and sets `PEXPIRE` atomically in one round trip.
5. Each pod only sees ~1/12th of a tenant's traffic. Setting `100 req/min` per pod lets the tenant send up to `1,200 req/min`; dividing by 12 (`8 req/min` per pod) breaks whenever load balancing is uneven or pod count changes during autoscaling. Architect it with a shared **Redis** cluster executing atomic **Lua scripts** keyed by `tenant_id` (with hash tags for multi-key scripts on Redis Cluster), a tight 50 ms timeout, and a local in-memory fallback limiter in case Redis is briefly unreachable.
6. On `GET /api/v1/catalog`, **fail open**: a Redis hiccup shouldn't take down your storefront, and a coarse local in-memory fallback limiter per pod prevents total collapse while Redis recovers. On `POST /api/v1/auth/verify-otp`, **fail closed** (return `503`): disabling rate limits on OTP verification lets an attacker brute-force 6-digit codes in seconds. Always emit alerts/metrics when the limiter errors so failures don't go unnoticed.
7. (a) You rate-limited an authenticated endpoint by IP address, and all 150 employees share one corporate NAT IP; fix it by keying authenticated routes on `user_id` or `tenant_id` instead of IP. (b) Your code trusted the raw client-sent `X-Forwarded-For` header, so the scraper forged a different IP on every request; fix it by configuring trusted proxy CIDRs and reading only the hop appended by your own edge proxy/load balancer.
8. Each export takes many seconds and holds a worker and DB connection open. Even 10 slow requests spread across a minute (or arriving at once) can pile up concurrently and starve the pool. Add a **per-tenant concurrency limit** (e.g., max 2 in-flight exports per tenant, tracked via a semaphore or Redis lease with TTL) and, better yet, move slow exports off the HTTP request path onto an async job queue (`202 Accepted`).
9. A **thundering herd (retry storm)**: all 4,000 clients waited the exact same 15 seconds and fired their retries simultaneously. Prevent it on the **client** by using **exponential backoff with random jitter** and a retry budget/cap, and on the **server** by adding small random jitter to `Retry-After` values (e.g., 15–25 s) so retries spread out smoothly.

</details>

## Related

- [REST](../02-apis/rest.md): `429 Too Many Requests`, `Retry-After`, idempotency keys for safe retries, and API conventions.
- [Authentication basics: passwords, sessions and tokens](../03-authentication/authentication-basics.md): protecting password login and token refresh endpoints against brute force and credential stuffing.
- [OWASP Top 10 for backends](../06-web-security/owasp-top-10-for-backends.md): defending login and OTP endpoints against brute force and credential stuffing, API4 unrestricted resource consumption, and failing closed on security checks.
- [Observability: instrumentation, monitoring and telemetry](observability.md): monitoring `429` rates, saturation metrics and per-tenant spikes to tune limits and alert on abuse.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): absorbing traffic bursts with queues so producers don't overwhelm downstream workers.
- Backpressure and load shifting (this section, not written yet): reacting to downstream saturation by slowing producers or shedding excess work.
- [Circuit breakers](circuit-breakers.md): failing fast when a downstream dependency is already unhealthy, paired with timeouts, backoff retries and bulkheads.
- Graceful degradation (this section, not written yet): serving reduced functionality instead of failing completely under heavy load.
- [Caching basics](../04-caching/caching-basics.md): protecting the database during a cache outage or avalanche, plus shared patterns like TTLs, jitter and fail-open timeouts.
- Server-side caching: Redis and Memcached (section 04, not written yet): Redis data structures, atomic Lua scripts and memory management.
- Web servers compared (section 05, not written yet): enforcing edge rate limits in NGINX, Caddy and other reverse proxies.
- [Rate limiter](../../system-design/02-building-blocks/rate-limiter.md): the whole system around these algorithms, as a design interview answer.
- [Cost and latency monitoring](../../ai/13-llm-observability/cost-and-latency-monitoring.md): applying token buckets, concurrency limits and jittered backoff to LLM provider RPM/TPM quotas and per-tenant spend caps.
- [Networking, OS and production reliability](../19-interview-questions/networking-os-and-production-reliability.md): senior interview scenarios on overload protection, retry budgets and backpressure.

## References

- [RFC 6585: Additional HTTP Status Codes](https://www.rfc-editor.org/rfc/rfc6585): defines `429 Too Many Requests`, response body guidance and uncacheable semantics.
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110): defines the `Retry-After` header (delay-seconds and HTTP-date) and `503 Service Unavailable`.
- [RateLimit header fields for HTTP (IETF HTTPAPI draft)](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/): standard structured `RateLimit` and `RateLimit-Policy` response headers using relative delta-seconds.
- [Scaling your API with rate limiters (Stripe Engineering)](https://stripe.com/blog/rate-limiters): token buckets in Redis with Lua, concurrency limiters and load shedders in production.
- [Handling Overload (Google SRE Book, Chapter 21)](https://sre.google/sre-book/handling-overload/): limits of static QPS caps, load shedding, retry budgets and client-side exponential backoff with jitter.
- [Rate Limiting (Redis Glossary)](https://redis.io/glossary/rate-limiting/) and [INCR command (Redis Docs)](https://redis.io/docs/latest/commands/incr/): distributed rate-limiting patterns with atomic Redis operations and key TTLs.
- [golang.org/x/time/rate (Go package documentation)](https://pkg.go.dev/golang.org/x/time/rate): Go's standard in-process token-bucket rate limiter (`Allow`, `Wait`, `Reserve`).
- [Module ngx_http_limit_req_module (NGINX documentation)](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html): leaky-bucket rate limiting at the reverse proxy layer (`limit_req_zone`, `burst`, `nodelay`, `limit_req_status`).
