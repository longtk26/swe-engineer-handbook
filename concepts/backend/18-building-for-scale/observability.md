---
title: "Observability: instrumentation, monitoring and telemetry"
track: backend
section: 18-building-for-scale
group: Building For Scale
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Observability: instrumentation, monitoring and telemetry

> **TL;DR:** Observability is the ability to figure out why a live system is misbehaving from the data it emits, without shipping new code or logging into a server. You get there by adding **instrumentation** to your code so it emits **telemetry** — structured logs, metrics and distributed traces — and running **monitoring** on top of that telemetry to detect problems and page on-call engineers. In an incident, the three signals work together: metrics alert you that something broke, traces show which service or query slowed down, and structured logs sharing the same `trace_id` explain why that specific request failed.

## Why it matters

Production bugs rarely reproduce on a laptop. Traffic comes in bursts, network calls time out, database connection pools fill up, and a single user click can fan out across five services and a message queue. Without good telemetry, debugging an outage turns into guessing, restarting pods and hoping the error goes away.

In a mid-level backend interview, observability shows up both on its own and inside system design or incident questions: "p99 latency on checkout jumped from 150 ms to 4 seconds — walk me through how you debug it", "when do you use a log, a metric or a trace?", "why did adding `user_id` to a Prometheus label crash our monitoring?", "how do you trace a request across services and a message queue?", and "what should wake someone up at 3 a.m.?"

## How it works

### Four terms that get mixed up

People often use these words interchangeably, but each names a different part of the pipeline:

| Term | What it means | Example |
|---|---|---|
| **Instrumentation** | Adding code, middleware or agents to a service so it records what it is doing | Wrapping HTTP handlers and database calls with an OpenTelemetry SDK |
| **Telemetry** | The raw data emitted by instrumented services | JSON log lines, latency histograms, distributed trace spans |
| **Monitoring** | Watching known failure modes with dashboards and alerts | Paging on-call when the 5xx error rate crosses 1% for five minutes |
| **Observability** | A property of the system: how well its telemetry lets you answer *new* questions you didn't predict ahead of time | Slicing a sudden timeout spike by tenant, deploy version and downstream dependency without redeploying |

A useful shorthand for interviews: **monitoring tells you *that* something is wrong (known unknowns); observability lets you ask *why* it is wrong (unknown unknowns).** Monitoring also splits into two views:

- **Black-box monitoring** checks the service from the outside, the way a user sees it (synthetic HTTP probes, uptime checks, response status codes). It catches real symptoms but can't tell you what's happening inside.
- **White-box monitoring** inspects internal telemetry emitted by the service itself (queue depth, DB pool wait time, garbage-collection pauses, spans). It explains the cause and warns you before users feel it.

### The three core signals

Most production telemetry falls into three signals. Each answers a different question and has a different cost profile:

| Signal | What it is | Best for | Storage & cost shape | Main limit |
|---|---|---|---|---|
| **Metrics** | Numeric measurements aggregated over time | Alerts, dashboards, trends, capacity planning | Cheap and fixed-size per unique label set | No per-request detail; high-cardinality labels blow up memory |
| **Logs** | Time-stamped records of discrete events | Exact error messages, business context, audit trails | Grows linearly with traffic and verbosity | Expensive at scale; hard to follow across services without a trace ID |
| **Traces** | Trees of timed operations (*spans*) for one request end to end | Finding which hop, lock or query caused latency or failure | High volume; usually sampled in production | Sampling can miss rare bugs unless configured carefully |

#### 1. Structured logs

Plain text logs like `failed to charge order 4821 for user 99: timeout` force humans and log systems to write brittle regular expressions. **Structured logs** emit each event as key-value pairs — usually JSON — so any log store can filter, group and aggregate on exact fields:

```json
{"time":"2026-12-08T10:14:22.418Z","level":"ERROR","msg":"http_request","trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","span_id":"00f067aa0ba902b7","method":"POST","route":"/api/v1/orders","status":502,"duration_ms":3012,"order_id":"ord_4821","err":"payment gateway timeout"}
```

Good logging habits on a backend:

- **Use log levels with discipline:** `ERROR` for failures that broke a request or job (not expected `400`/`404` client mistakes); `WARN` for recoverable surprises (a retry succeeded, a fallback cache was used); `INFO` for high-signal lifecycle and request summaries; `DEBUG` off by default in production.
- **Prefer wide, canonical log lines:** instead of logging 15 scattered `INFO` lines for one HTTP request, accumulate key fields (`user_id`, `route`, `status`, `db_queries`, `duration_ms`, `err`) and emit **one rich structured line** when the request finishes. It is cheaper and far easier to search.
- **Never log secrets or unnecessary PII:** strip `Authorization` headers, cookies, API keys, passwords and card numbers before logs leave the process.

#### 2. Metrics

A metric is a numeric time series identified by a name and a small set of key-value **labels** (also called *attributes* or *tags*), such as `http_requests_total{method="POST",route="/api/v1/orders",status="500"}`.

Prometheus and OpenTelemetry define four classic metric shapes:

| Type | Behavior | Typical use | How you query it |
|---|---|---|---|
| **Counter** | Only goes up (or resets to 0 on restart) | Total requests, total errors, jobs processed, bytes sent | `rate()` or `increase()` over a window — never compute rates inside the app |
| **Gauge** | Goes up and down to reflect current state | Active connections, memory in use, goroutines, queue length | Current value, min, max or average over time |
| **Histogram** | Counts observations into buckets (`<= 50 ms`, `<= 100 ms`, …) plus `_sum` and `_count` | Request duration, response size | Estimate percentiles (`p50`, `p95`, `p99`) across *all* instances with `histogram_quantile()` |
| **Summary** | Computes quantiles (`p95`, `p99`) on the client over a sliding window | Single-process latency only | Cannot be aggregated across pods — avoid for fleet-wide latency |

Two metric rules interviewers test almost every time:

1. **Use percentiles, not averages, for latency.** If 99 requests take 20 ms and 1 takes 5,000 ms, the mean is 70 ms — hiding the fact that 1% of users wait five seconds. Watch **p50** (median, the typical user), **p95**, and **p99** (tail latency, which is where retries, lock contention and cold caches show up). Always compute fleet percentiles from **histograms** (or native/exponential histograms), never by averaging per-pod summaries.
2. **Guard label cardinality.** Every unique combination of label values creates a separate time series in memory and on disk. Three labels with 10 values each produce `10 × 10 × 10 = 1,000` series. Putting an unbounded value — `user_id`, `order_id`, `request_id`, client IP or a raw URL path like `/orders/4821` — into a metric label creates millions of series and takes down the metrics backend. Use the matched **route template** (`/orders/:id`) in metrics, and keep high-cardinality IDs in logs and trace spans.

Metric naming conventions (Prometheus style): start with a domain prefix (`http_`, `db_`), use base units in plural (`_seconds`, `_bytes`, never `_ms` or `_mb`), and end counters with `_total` (e.g., `http_request_duration_seconds`, `http_requests_total`).

#### 3. Distributed traces

When a request crosses an API gateway, an order service, a payment service, a PostgreSQL database and a message queue, logs on each machine sit in separate streams. A **distributed trace** stitches the whole journey into one timeline.

- A **trace** represents one end-to-end request and has a globally unique **Trace ID**.
- A **span** represents one unit of work inside that trace (an HTTP handler, an outbound RPC, a SQL query, a cache lookup). Each span records its `span_id`, its `parent_span_id`, start time, duration, status (`OK` / `ERROR`), key-value **attributes** (such as `db.system=postgresql`, `http.route=/orders/:id`) and timestamped **events** (such as an exception or retry).
- The spans form a tree, usually rendered as a waterfall chart. One glance shows whether latency came from one slow database query, an N+1 loop of 50 sequential queries, a downstream timeout or time spent waiting in a queue.

**Context propagation** is how downstream services know which trace they belong to. The industry standard is **W3C Trace Context**, which sends two HTTP headers:

- `traceparent`: `00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`
  - `00`: format version
  - `4bf92f3577b34da6a3ce929d0e0e4736`: 32-hex-char `trace_id` (shared by every span in the trace)
  - `00f067aa0ba902b7`: 16-hex-char `parent_id` (the caller's `span_id`)
  - `01`: `trace_flags` (the lowest bit is the sampled flag: `01` = sampled, `00` = not sampled)
- `tracestate`: optional comma-separated vendor-specific `key=value` pairs passed along without breaking interoperability.

The same headers travel in gRPC metadata and **message broker headers** (Kafka record headers, RabbitMQ headers, Pub/Sub attributes). When a consumer reads a message, it extracts the parent context (or attaches a **span link** when batching many messages together) so async processing stays attached to the request that triggered it. Never put PII in `traceparent` or `tracestate`.

**Sampling** controls tracing cost at high traffic, because recording every span of every request at 50,000 RPS is expensive:

| Strategy | Where the decision happens | How it works | Trade-off |
|---|---|---|---|
| **Head-based sampling** | At the entry point (root span), before work runs | Keep a fixed percentage (e.g., 1% or 5%) and propagate the sampled flag in `traceparent` | Very cheap — dropped traces never build spans — but throws away 95–99% of rare errors and slow outliers |
| **Tail-based sampling** | In a collector *after* all spans of a trace finish | Buffer spans briefly, keep 100% of traces with errors or latency above a threshold (e.g., > 500 ms), and keep a small sample of healthy traces | Captures the exact incidents you care about, but needs stateful collectors routing all spans of the same `trace_id` to the same collector instance (higher memory and complexity) |

#### Correlating the three signals

Signals are far more powerful linked together than isolated:

1. **Metrics → Traces:** include **exemplars** on latency histograms (a sample `trace_id` attached to a slow bucket) or filter traces by the same `service` and `route` shown on the dashboard.
2. **Traces → Logs:** inject `trace_id` and `span_id` into every structured log emitted while a span is active. Clicking a failing span jumps straight to the logs for that request across all services.
3. **Logs → Traces:** a customer reports an error with a request or trace ID; you open the trace to see every hop that request took.

### Instrumentation and OpenTelemetry

**Instrumentation** comes in two forms:

- **Automatic (library/middleware) instrumentation:** drop-in middleware and wrappers around your HTTP router, HTTP client, gRPC server, database driver and message broker. With minimal setup, you get consistent request metrics, spans and `traceparent` propagation for every call.
- **Manual instrumentation:** custom spans, attributes and metrics you add around business-critical code — such as `payment.charge`, `checkout.retries_total`, or the `tenant_tier` attribute on a span.

**OpenTelemetry (OTel)** is the vendor-neutral standard for generating, collecting and exporting logs, metrics and traces (plus **baggage** — small key-value pairs propagated across services — and emerging continuous **profiles**). Instead of wiring vendor-specific SDKs into your codebase:

1. Your service instruments with the OpenTelemetry API and SDK and exports over **OTLP** (OpenTelemetry Protocol) asynchronously in batches.
2. An **OpenTelemetry Collector** runs alongside your services (as an agent or gateway), receives OTLP, runs **processors** (batching, retrying, scrubbing PII, tail-based sampling), and **exports** to whichever backends you use (Prometheus, Grafana Tempo/Jaeger, Loki/Elasticsearch, Datadog, Honeycomb).
3. Switching vendors or sending to two backends at once becomes a collector config change instead of a code rewrite.

### What to measure: Golden Signals, RED and USE

When you start instrumenting a service, don't guess which metrics to create. Three standard checklists cover almost every backend:

- **The Four Golden Signals** (Google SRE, for user-facing services):
  1. **Latency:** how long requests take — measured separately for *successful* and *failed* requests, because fast `500` errors make combined latency look artificially low.
  2. **Traffic:** demand on the system (HTTP requests/sec, messages/sec, database queries/sec).
  3. **Errors:** rate of failed requests — explicit (`5xx`), implicit (`200` with a broken body), or policy failures (too slow).
  4. **Saturation:** how close a constrained resource is to full (CPU, memory, disk I/O, DB connection pool usage, worker queue depth). Saturation rises *before* errors start.
- **RED** (request-driven services and microservices): **R**ate (requests/sec), **E**rrors (failed requests/sec), **D**uration (latency distribution). A compact subset of the Golden Signals for every API endpoint.
- **USE** (infrastructure and shared resources — hosts, pools, queues, disks): **U**tilization (% busy), **S**aturation (work waiting in queue), **E**rrors (hardware or pool errors).

### SLIs, SLOs, error budgets and alerting

Metrics only help when you know what "good" looks like.

- **SLI (Service Level Indicator):** a quantitative measure of user experience, usually a ratio of `good events / total events`. Examples: percentage of non-5xx HTTP responses, or percentage of `POST /orders` requests finishing under 300 ms.
- **SLO (Service Level Objective):** the internal target for an SLI over a rolling window — for example, "99.9% of requests succeed over 30 days" or "99% finish under 300 ms over 7 days." Never target 100%: the last fraction of a percent costs dramatically more and prevents normal deployments.
- **SLA (Service Level Agreement):** an external contract with customers, with a looser target than the internal SLO (e.g., 99.5% SLA backing a 99.9% SLO) and a consequence (credits or refunds) if missed.
- **Error budget:** `100% − SLO`. A 99.9% monthly availability SLO gives a **0.1% error budget** (~43 minutes of full downtime per 30 days, or 1,000 failed requests per million). While budget remains, teams ship features freely; when outages burn through the budget, feature work pauses to fix reliability.

**Alerting on symptoms, not causes:**

- **Page humans only for actionable, user-impacting symptoms** — typically when you are burning through your SLO error budget fast (e.g., multi-window burn-rate alerts: a 14× burn rate over 1 hour and 5 minutes fires a page; a slow 2× burn creates a ticket).
- **Don't page on internal causes alone** like "CPU > 80% for 2 minutes" or "one pod restarted." If users aren't affected and autoscaling handles it, waking an engineer creates alert fatigue until real pages get ignored. Keep cause metrics on dashboards to speed up diagnosis once a symptom alert fires.

## In practice

### Correlated HTTP middleware in Go

One middleware can start (or join) a trace span, record low-cardinality RED metrics using the route template, and emit a single canonical JSON log line carrying `trace_id` and `span_id` via `log/slog`:

```go
type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (r *statusRecorder) WriteHeader(code int) {
	r.status = code
	r.ResponseWriter.WriteHeader(code)
}

func ObservabilityMiddleware(
	logger *slog.Logger,
	tracer trace.Tracer,
	reqCount metric.Int64Counter,
	reqDuration metric.Float64Histogram,
) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()

			// 1. Extract incoming W3C traceparent header and start a server span.
			ctx := otel.GetTextMapPropagator().Extract(r.Context(), propagation.HeaderCarrier(r.Header))
			ctx, span := tracer.Start(ctx, r.Method+" "+r.Pattern, trace.WithSpanKind(trace.SpanKindServer))
			defer span.End()

			rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
			next.ServeHTTP(rec, r.WithContext(ctx))

			// 2. Use the matched route pattern (e.g. "/orders/{id}"), NEVER r.URL.Path.
			route := r.Pattern
			if route == "" {
				route = "unmatched"
			}
			elapsed := time.Since(start)
			attrs := metric.WithAttributes(
				attribute.String("http.method", r.Method),
				attribute.String("http.route", route),
				attribute.Int("http.status_code", rec.status),
			)
			reqCount.Add(ctx, 1, attrs)
			reqDuration.Record(ctx, elapsed.Seconds(), attrs)

			if rec.status >= 500 {
				span.SetStatus(codes.Error, http.StatusText(rec.status))
			}

			// 3. One canonical structured log line tied to the active trace.
			sc := span.SpanContext()
			level := slog.LevelInfo
			if rec.status >= 500 {
				level = slog.LevelError
			}
			logger.LogAttrs(ctx, level, "http_request",
				slog.String("trace_id", sc.TraceID().String()),
				slog.String("span_id", sc.SpanID().String()),
				slog.String("method", r.Method),
				slog.String("route", route),
				slog.Int("status", rec.status),
				slog.Int64("duration_ms", elapsed.Milliseconds()),
			)
		})
	}
}
```

When the handler calls a downstream service, pass the request `ctx` — never `context.Background()` — and inject trace headers into the outgoing request (or use an instrumented transport such as `otelhttp.NewTransport`):

```go
req, err := http.NewRequestWithContext(ctx, http.MethodPost, paymentURL, body)
if err != nil {
	return err
}
otel.GetTextMapPropagator().Inject(ctx, propagation.HeaderCarrier(req.Header))
resp, err := httpClient.Do(req)
```

For message brokers, inject the same `propagation.MapCarrier` into the Kafka record headers or Pub/Sub attributes before publishing, and extract it on the consumer side before handling the message.

### Debugging a live incident step by step

Suppose an alert fires: *p99 latency on `POST /api/v1/orders` jumped from 150 ms to 3.8 s*. A structured walkthrough:

1. **Scope the blast radius (metrics):** check the RED dashboard. Is traffic up? Are errors rising too, or only latency? Is it every route or just `POST /api/v1/orders`? Did a deployment or config change land right before the jump?
2. **Check saturation (USE metrics):** look at CPU throttling, memory/GC pauses, database connection pool wait time, DB CPU/locks, and downstream client latency.
3. **Inspect slow traces:** open 3–5 traces from the slow histogram bucket (> 2 s) and read the span waterfall.
   - One long SQL span → check query plan, missing index or row lock contention.
   - 80 tiny identical SQL spans in sequence → N+1 query regression.
   - A 3-second gap *before* the SQL span starts → waiting for a free connection in the DB pool.
   - A long outbound HTTP span → downstream service slowdown or retry storm.
4. **Pull correlated logs:** filter structured logs by the slow trace's `trace_id` across all services to see the exact error messages, retry attempts, query parameters (sanitized) or tenant affected.
5. **Mitigate first, root-cause second:** roll back a bad release, shed load or increase a bottlenecked pool to stop user impact, then write a post-incident fix and add a regression metric or alert if there was a blind spot.

### Typical production defaults

| Area | Common default | Why |
|---|---|---|
| Log format & sink | JSON to `stdout` / `stderr` | Container runtimes and log shippers collect streams without local disk-rotation bugs |
| Route metric label | Route template (`/orders/:id`), `"unmatched"` for 404s | Prevents bots probing random URLs from exploding metric cardinality |
| Histogram units | Seconds (`_seconds`) with exponential/native histograms or buckets spanning `5ms`–`10s` | Standard base unit; covers both fast cache hits and multi-second timeouts |
| Trace sampling | Tail-based: 100% of errors and slow traces + 1–5% of healthy traffic (or head-based 1–10% if collector budget is tight) | Controls cost while still catching incidents |
| Telemetry export | Batched, asynchronous OTLP to a local/gateway OTel Collector with bounded queues | A slow telemetry backend must drop telemetry rather than block or OOM the app |
| Paging alerts | Multi-window SLO burn-rate alerts (fast burn pages, slow burn tickets) | High signal-to-noise; wakes engineers only when error budget is truly at risk |

## Pitfalls

- **High-cardinality labels in metrics.** Putting `user_id`, `order_id`, IP addresses or raw URL paths into Prometheus/OTel metric labels explodes time-series counts and crashes the metrics store. Keep unbounded IDs in logs and trace span attributes.
- **Averaging latency or aggregating client-side summaries.** Averages hide tail latency spikes, and `Summary` quantiles cannot be summed or averaged across pods. Measure fleet latency with histograms and query `p50`, `p95` and `p99`.
- **Mixing successful and failed latency.** Fast `500` or `401` errors pull overall latency down and hide slowdowns on real traffic. Split latency metrics by status class (`2xx`/`4xx`/`5xx`) or outcome.
- **Logging secrets, tokens or raw PII.** Dumping `Authorization` headers, session cookies, passwords or full request bodies into logs leaks credentials to everyone with log access. Scrub sensitive fields centrally.
- **Breaking trace context across boundaries.** Creating `context.Background()` inside a handler, spawning a goroutine without copying context, or forgetting to inject `traceparent` into outbound HTTP calls and message broker headers splits one request into disconnected traces.
- **Head-sampling away rare bugs.** Fixed 1% head sampling drops 99% of intermittent errors before you know they failed. Use tail-based sampling (or always-sample flags for specific debug traffic) when capturing errors matters.
- **Alerting on noisy internal causes.** Paging on short CPU spikes or single-pod restarts causes alert fatigue. Page on user-facing SLO burn rates; keep resource metrics for dashboards and capacity alerts.
- **Log spam inside loops or synchronous telemetry export.** Logging at `INFO` per item in a 10,000-row batch burns CPU and log bills; exporting traces synchronously on the request path lets a slow collector take down your API.

## Self-check

1. What is the difference between monitoring and observability, and why isn't a dashboard of CPU and error rate enough during an unfamiliar outage?
2. An alert fires: p99 latency on `GET /api/v1/projects` jumped from 80 ms to 2.5 s, while p50 barely moved (35 ms). Walk through how you use metrics, traces and logs together to find the cause.
3. A teammate adds `user_id` and `request_path` (e.g. `/orders/98231`) as labels on `http_requests_total` so they can debug per-user errors in Prometheus. What goes wrong, and where should those fields live instead?
4. Your service runs 12 replicas behind a load balancer. Why should you record request latency as a **histogram** instead of a **summary**, and why shouldn't you rely on mean latency?
5. A checkout request hits the API gateway, calls the order service over HTTP, publishes an `OrderPlaced` event to Kafka, and is processed by a billing worker. How do you keep all four hops inside one distributed trace?
6. Compare head-based and tail-based trace sampling. Your service handles 20,000 RPS and has a 0.05% intermittent 500 error that you need traces for — which strategy fits and what operational cost does it add?
7. What are the Four Golden Signals? Why should you track error latency separately from success latency?
8. Your service has a 99.9% monthly availability SLO and an alert that pages on-call whenever any pod hits 80% CPU for 2 minutes. What's wrong with that alerting setup, and how would you redesign it?
9. Why is emitting one wide structured log line at the end of a request usually better than scattering ten `INFO` log statements across handlers and repositories?

<details>
<summary>Answers</summary>

1. Monitoring checks known conditions against thresholds (dashboards and alerts for expected failures). Observability is whether the system's telemetry lets you investigate *new, unexpected* failures without deploying new code. CPU and overall error rate tell you *something* changed, but without correlated traces, granular route/dependency breakdowns and structured logs, you can't slice the failure by tenant, query, deploy version or downstream hop to find *why*.
2. First check metrics to narrow the scope: did traffic spike, did a deploy land, are errors rising, and are DB pool wait times or downstream latencies climbing? Because p50 is unchanged, the issue hits only a slice of requests (for example large accounts, cache misses, lock contention or a specific query path). Next open slow traces (> 2 s) for `GET /api/v1/projects` and inspect the span waterfall to see which span dominates (a slow SQL query, an N+1 burst of DB spans, pool wait time or a downstream retry). Finally query structured logs by the `trace_id` of those slow traces to see the exact tenant, query parameters (sanitized) and any warnings or retries.
3. Both `user_id` and raw `request_path` have unbounded cardinality. Every unique value creates new time series in Prometheus, multiplying across methods, status codes and replicas until Prometheus runs out of memory or blows up storage costs (especially if bots scan random 404 URLs). Replace `request_path` with the bounded route template (`/orders/:id`, and `"unmatched"` for 404s), drop `user_id` from metric labels, and put `user_id` and the raw path into structured logs and trace span attributes instead.
4. A `Summary` calculates quantiles locally inside each replica, and mathematically you cannot average or sum per-pod p99s to get the fleet p99. A `Histogram` counts requests into shared buckets across every replica, so the metrics server can sum buckets across all 12 pods and compute an accurate fleet-wide p95/p99. Mean latency hides outliers: if 99% of requests take 20 ms and 1% take 4 seconds, the average looks fine (~60 ms) while 1 in 100 users suffers.
5. Propagate W3C Trace Context (`traceparent` and `tracestate`) at every hop. The gateway starts a trace and sends `traceparent` in the HTTP headers to the order service. The order service extracts that context into `ctx`, creates a child span, and injects the updated `traceparent` into the Kafka record headers before producing `OrderPlaced`. The billing worker extracts the header from the Kafka message (creating a child span or a span link if processing a batch) and keeps `ctx` through its database calls, while logging `trace_id` on every structured log line.
6. Head-based sampling decides at the start of a request (cheap, low memory, zero collector state), but a 1% sample drops 99% of your 0.05% errors. Tail-based sampling decides in the collector *after* the trace completes, letting you keep 100% of error and high-latency traces plus a small fraction of healthy ones. The operational cost is stateful collectors: all spans with the same `trace_id` must be routed to the same collector instance and buffered in memory until the trace finishes, which increases memory usage, network hops and collector complexity.
7. Latency, Traffic, Errors and Saturation. Error responses (such as a fast `500` when a database connection drops immediately, or a `401`) often return in a few milliseconds; mixing them with successful requests drags average and percentile latency down and masks real slowdowns on successful traffic.
8. High CPU on a single pod is an internal cause, not necessarily a user-facing problem — autoscaling or load balancing may absorb it with zero impact, so paging creates alert fatigue. Redesign alerts around the SLO using **multi-window burn-rate alerts**: page on-call when error rate or latency is burning through the 0.1% error budget fast enough to threaten the monthly SLO (for example, fast burn over 5 minutes and 1 hour), route slower burns to a ticket, and keep CPU/saturation metrics on dashboards for diagnosis and capacity planning.
9. One wide canonical log line per request gives you all relevant context (route, status, duration, `trace_id`, `user_id`, DB query count, error cause) in a single searchable event without having to join ten separate log lines together, cuts log volume and ingestion cost sharply, and avoids cluttering logs with low-value "entered function X" noise.

</details>

## Related

- [REST](../02-apis/rest.md): HTTP methods, status codes and headers where request metrics and `traceparent` propagation live.
- [OWASP Top 10 for backends](../06-web-security/owasp-top-10-for-backends.md): security logging and alerting (A09), scrubbing tokens and PII from logs, and safe error handling (A10).
- [CI/CD basics](../../devops/11-ci-cd-tools/ci-cd-basics.md): using RED metrics, SLO burn-rate alerts and release markers to validate canary rollouts and trigger fast rollbacks.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): propagating trace context across async messages and monitoring consumer lag, redeliveries and dead-letter queues.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): why splitting a monolith into services makes distributed tracing, centralized logging and per-service metrics mandatory.
- [The N+1 problem](../01-relational-databases/n-plus-one-problem.md): a classic performance bug that shows up clearly as a waterfall of repeated database spans in a distributed trace.
- [Database indexes](../16-scaling-databases/database-indexes.md): diagnosing and fixing missing indexes when a distributed trace points to a slow SQL span.
- [Data replication](../16-scaling-databases/data-replication.md): monitoring replication lag, standby health and inactive replication slots before they cause stale reads or outages.
- [Caching basics](../04-caching/caching-basics.md): measuring cache hit ratio, eviction rate, miss latency and fallback spikes to tell whether a cache is helping.
- [Throttling and rate limiting](throttling-and-rate-limiting.md): capping request rates, tracking `429` spikes and saturation metrics, and choosing when to shed load.
- Building for scale (this section, not written yet): scaling strategies that rely on observability to find real bottlenecks.
- [Circuit breakers](circuit-breakers.md): tracking breaker state gauges, state transitions, short-circuited calls and tail latency to tune timeouts and catch open circuits.
- Graceful degradation and Backpressure and load shifting (this section, not written yet): resilience patterns whose triggers and health are driven by metrics and alerts.
- Profiling database performance (section 09, not written yet): digging into slow queries once a trace points at the database.
- Infrastructure monitoring, Log management and Observability tools compared (DevOps track, sections 13, 14 and 16, not written yet): comparing Prometheus, Grafana, Jaeger, Loki, Elastic Stack, Datadog and OpenTelemetry deployments.
- [Cost and latency monitoring](../../ai/13-llm-observability/cost-and-latency-monitoring.md): extending OTel metrics, traces and cardinality discipline to LLM streaming latency (TTFT, TPOT, ITL), token buckets, prompt caching and GPU saturation.
- Tracing and logging and Production monitoring (AI track, section 13, not written yet): prompt/tool traces and ongoing quality monitoring in AI-powered services.
- [Scaling from one server to millions of users](../../system-design/01-foundations/scaling-from-one-server-to-millions-of-users.md): logs and metrics once there are many servers.
- [Networking, OS and production reliability](../19-interview-questions/networking-os-and-production-reliability.md): debugging `TIME_WAIT`, FD exhaustion, `SIGTERM` `502` waves and Kafka consumer lag in interviews.

## References

- [OpenTelemetry Concepts](https://opentelemetry.io/docs/concepts/): vendor-neutral framework overview covering [signals](https://opentelemetry.io/docs/concepts/signals/) ([traces](https://opentelemetry.io/docs/concepts/signals/traces/), [metrics](https://opentelemetry.io/docs/concepts/signals/metrics/), [logs](https://opentelemetry.io/docs/concepts/signals/logs/)), [instrumentation](https://opentelemetry.io/docs/concepts/instrumentation/), [context propagation](https://opentelemetry.io/docs/concepts/context-propagation/) and [sampling](https://opentelemetry.io/docs/concepts/sampling/).
- [W3C Trace Context Specification](https://www.w3.org/TR/trace-context/): the `traceparent` and `tracestate` HTTP header formats, parsing rules and privacy constraints.
- [Prometheus Metric Types](https://prometheus.io/docs/concepts/metric_types), [Metric and Label Naming](https://prometheus.io/docs/practices/naming) and [Instrumentation Best Practices](https://prometheus.io/docs/practices/instrumentation): counters, gauges, histograms vs summaries, base units and avoiding high-cardinality labels.
- [Monitoring Distributed Systems (Google SRE Book, Chapter 6)](https://sre.google/sre-book/monitoring-distributed-systems/): the Four Golden Signals, white-box vs black-box monitoring and symptom-based alerting.
- [Service Level Objectives (Google SRE Book, Chapter 4)](https://sre.google/sre-book/service-level-objectives/) and [Alerting on SLOs (Google SRE Workbook)](https://sre.google/workbook/alerting-on-slos/): SLIs, SLOs, SLAs, error budgets and multi-window burn-rate alerts.
- [Structured Logging with slog (Go Blog)](https://go.dev/blog/slog) and [log/slog package reference](https://pkg.go.dev/log/slog): Go's standard library structured logger used in the middleware example.
