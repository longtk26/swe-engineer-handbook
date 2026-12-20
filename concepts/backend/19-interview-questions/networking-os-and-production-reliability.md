---
title: Networking, OS and production reliability
track: backend
section: 19-interview-questions
group: Above Mid-Level
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Networking, OS and production reliability

> **TL;DR:** Senior backend rounds love "production is on fire" debugging scenarios where application code looks clean: `TIME_WAIT` port exhaustion from unpooled HTTP clients, `Too many open files` at 40% CPU, HTTP/2 head-of-line blocking, stale DNS caches after failover, `502` waves during Kubernetes deploys from a `SIGTERM` race, and cascading failures or Kafka consumer OOMs under load.

## The problem

Your service sits at 35% CPU and 40% RAM, yet outbound API calls start timing out with 28,000 sockets in `TIME_WAIT`, and the process suddenly crashes with `Too many open files`. On the next deploy, rolling out a healthy release triggers a 5-second burst of `502 Bad Gateway` errors for users.

These failures happen at the boundary between your code, the Linux kernel and the network. Mid-level engineers often blame the cloud provider or restart pods; senior engineers trace the socket, signal and pool lifecycle to fix the root cause.

*What OS, networking and resiliency mechanics explain these production outages, and how do we prevent them?*

## How it works

Five production debugging patterns show up repeatedly in above-mid-level backend interviews.

### 1. `TIME_WAIT` port exhaustion and file-descriptor limits

Creating a fresh HTTP client inside every request handler opens a new TCP connection, sends one call, and closes it — leaving the ephemeral port stuck in **`TIME_WAIT`** for ~60 seconds. At 500 outbound calls/sec, you exhaust all ~28,000 ephemeral ports in under a minute.

- **Fix:** reuse a single pooled HTTP client/transport with **HTTP Keep-Alive** enabled (never hack `tcp_tw_recycle` kernel flags to mask missing pooling).
- **`Too many open files` at low CPU/RAM:** in Linux, *everything is a file* — every TCP socket, DB connection, pipe and open log consumes one **File Descriptor (FD)**. A leaky response body (`resp.Body.Close()` forgotten) or a low `ulimit -n` (default 1,024) kills the process long before memory runs out.

### 2. HTTP/2 head-of-line blocking and stale DNS

Switching microservice calls from HTTP/1.1 to one shared HTTP/2 connection eliminates *application-layer* head-of-line (HoL) blocking, but **TCP still suffers transport-layer HoL blocking**. If a single TCP packet drops on a lossy link, the kernel stalls *every* multiplexed HTTP/2 stream on that connection until the packet is retransmitted (which is why HTTP/3 runs over QUIC/UDP).

**Stale DNS after failover:** a primary database fails over to a new IP, yet pods keep hitting the dead IP for hours. Two causes:

- **Runtime DNS caching:** older JVM defaults cached successful DNS lookups indefinitely (`networkaddress.cache.ttl`), ignoring a 30-second DNS TTL.
- **Long-lived connection pools:** even after DNS updates, idle TCP connections in a pool stay bound to the old IP until you cap connection max lifetime (`SetConnMaxLifetime`) or drain dead sockets on error.

### 3. Zero-downtime deploys and the Kubernetes `SIGTERM` race

During a Kubernetes rollout or scale-down, `502 Bad Gateway` errors spike for ~5 seconds even though the app catches `SIGTERM`. The root cause is that two things happen **in parallel**: kubelet sends `SIGTERM` to your container *at the exact same time* the control plane updates Endpoints and kube-proxy / ingress routing tables.

![Kubernetes sending SIGTERM in parallel with endpoint removal, and a preStop drain delay preventing 502 errors during rollout](diagrams/graceful-shutdown-race.drawio.svg)

**In short:** traffic keeps arriving for a few seconds *after* `SIGTERM` while load balancers finish updating — wait briefly before closing the listener, then drain in-flight requests cleanly.

1. **Pod enters `Terminating`:** Kubernetes starts removing the pod IP from Service Endpoints/iptables *and* triggers the container's `preStop` hook / `SIGTERM` in parallel.
2. **Wait for routing propagation (`preStop` sleep 5–10s):** fail the readiness probe (or keep serving arriving requests during the short drain delay) until load balancers stop sending new traffic.
3. **Stop accepting, finish in-flight (`server.Shutdown`):** reject new connections, wait for active handlers to finish within `terminationGracePeriodSeconds` (e.g. 30s), then close DB pools and flush logs before exiting `0`.

### 4. Breaking cascading failures

A downstream service that **hangs for 10 seconds** is far deadlier than one that fails with `500` in 5 ms: hanging calls pin worker threads, sockets and DB connections while callers retry and multiply load.

![Request passing through an overall deadline, single-layer retry with budget, circuit breaker, bulkhead and per-attempt timeout](diagrams/cascade-defense-layers.drawio.svg)

**In short:** stack four defenses in strict order so one slow dependency fails fast without starving healthy endpoints.

1. **Overall deadline + single-layer retries:** propagate the caller's remaining deadline downstream; retry only transient errors on idempotent calls (or with an `Idempotency-Key`), using **exponential backoff + random jitter** and a **~10% retry budget** at *one* layer only (3 retries across 3 hops = 27× load).
2. **Circuit breaker:** track failure and slow-call rates over a rolling window (ignoring `4xx` client errors and caller cancellations); trip **Open** to fail fast locally and probe gently in **Half-Open**.
3. **Bulkhead:** cap max concurrent calls or sockets per dependency so one sick downstream cannot starve pools needed by healthy endpoints.
4. **Per-attempt timeout:** innermost around every network call (never use an infinite default client timeout).

### 5. Backpressure and Kafka consumer OOMs

Under a 10× traffic spike, a Kafka consumer fetches large batches faster than it can process them, buffers them in unbounded in-memory queues, and gets OOM-killed — triggering a rebalance storm across the consumer group.

- **Bound every queue:** use fixed-size worker queues and pause partition consumption (`pause()`/`resume()`) when downstream saturation rises so backpressure stays in Kafka's disk log, not in heap RAM.
- **Tune poll settings:** keep `max.poll.records` small enough to finish well inside `max.poll.interval.ms` so the broker doesn't evict a healthy-but-slow consumer.
- **Isolate poison pills and autoscale on lag:** route malformed messages to a **Dead-Letter Queue (DLQ)** after capped retries so one bad record doesn't block a partition forever, and scale consumer replicas on **consumer lag** (up to the partition count) rather than CPU alone.

## In practice

A Go HTTP server handling `SIGTERM` with a short propagation delay and graceful in-flight drain:

```go
ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, syscall.SIGINT)
defer stop()

go func() { _ = srv.ListenAndServe() }()
<-ctx.Done() // SIGTERM received

isReady.Store(false)           // fail /readyz immediately
time.Sleep(5 * time.Second)    // let LB / kube-proxy stop routing new requests

shutdownCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
defer cancel()
_ = srv.Shutdown(shutdownCtx)  // finish in-flight requests, then close DB pools
```

## Pitfalls

- **Closing `http.Server` immediately on `SIGTERM`.** Without a 5–10s `preStop` or readiness drain delay, requests already routed by kube-proxy hit a closed socket and fail with `502`.
- **Leaving `http.DefaultClient` in Go (or default infinite timeouts).** A single stalled third-party endpoint holds goroutines and file descriptors forever until the pod dies.
- **Forgetting to drain and close HTTP response bodies.** In Go, omitting `io.Copy(io.Discard, resp.Body)` and `resp.Body.Close()` prevents TCP connection reuse and leaks sockets into `TIME_WAIT`.
- **Autoscaling Kafka consumers past the partition count.** Extra consumer instances beyond the topic's partition count sit completely idle; plan partition count for peak parallelism.

## Self-check

1. Outbound API calls fail at 30% CPU with 28,000 sockets in `TIME_WAIT`. What is wrong, and how do you fix it?
2. Why can a service crash with `Too many open files` while CPU and RAM are below 50%?
3. Why can one dropped TCP packet stall *every* concurrent stream on a shared HTTP/2 connection, and how does HTTP/3 avoid it?
4. Why do rolling Kubernetes deploys cause a 5-second burst of `502`s even when the app handles `SIGTERM`?
5. Why is a 10-second downstream hang deadlier than a 5 ms `500`, and in what order do **retries**, **circuit breaker**, **bulkhead** and **per-attempt timeout** nest?
6. Kafka consumers keep OOM-crashing under a traffic spike. Give three fixes to stabilize them.

<details>
<summary>Answers</summary>

1. The code opens a fresh TCP connection per request (new HTTP client or no Keep-Alive). Closed sockets stay in `TIME_WAIT` (~60s), exhausting ephemeral ports. Reuse a pooled HTTP client with Keep-Alive and always drain/close response bodies.
2. In Linux, every socket, DB connection and file uses a **File Descriptor (FD)** capped by `ulimit -n`. Check both a low `nofile` limit and FD leaks (unclosed HTTP bodies, DB rows or files).
3. HTTP/2 multiplexes streams onto one TCP connection. TCP enforces ordered delivery, so one lost packet blocks the entire receive window for all streams until retransmitted. **HTTP/3** uses **QUIC (UDP)**, where streams are independent.
4. Kubernetes sends `SIGTERM` in parallel with updating Service Endpoints and kube-proxy/ingress rules. Closing the listener immediately rejects traffic routed during those 2–5 seconds. Fail `/readyz`, wait 5–10s (`preStop` sleep) while draining, then call `Shutdown()` within `terminationGracePeriodSeconds`.
5. A 5 ms `500` frees threads and sockets immediately; a 10s hang pins them until pools exhaust and cascade upstream. Nest: **Overall Deadline → Retry (backoff + jitter + budget, one layer) → Circuit Breaker → Bulkhead → Per-Attempt Timeout → Downstream**, aborting retries on `ErrOpenState`.
6. Use **bounded worker queues** and pause partition polling when saturated; tune `max.poll.records` inside `max.poll.interval.ms` to prevent rebalance storms; route poison pills to a **DLQ** and autoscale on **consumer lag** (up to partition count).

</details>

## Related

- [Circuit breakers](../18-building-for-scale/circuit-breakers.md): Closed/Open/Half-Open states, error classification, retries and bulkheads in depth.
- [Throttling and rate limiting](../18-building-for-scale/throttling-and-rate-limiting.md): protecting services from overload at the edge.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): tracking p99 latency, saturation, FD counts and consumer lag.
- [HTTP versions](../../basics/01-internet/http-versions.md): HTTP/1.1 vs HTTP/2 multiplexing vs HTTP/3 over QUIC.
- [Domain names and DNS](../../basics/01-internet/domain-names-and-dns.md): DNS resolution, TTLs and caching layers.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): Kafka partitions, consumer groups and backpressure.

## References

- [Pod Lifecycle: Termination of Pods (Kubernetes Documentation)](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/): parallel `SIGTERM`, `preStop` hooks, endpoint removal and `terminationGracePeriodSeconds`.
- [Addressing Cascading Failures (Google SRE Book, Chapter 22)](https://sre.google/sre-book/addressing-cascading-failures/): resource exhaustion from slow dependencies, deadline propagation and breaking cascades.
- [Handling Overload (Google SRE Book, Chapter 21)](https://sre.google/sre-book/handling-overload/): load shedding, retry budgets and per-request limits.
- [Timeouts, retries, and backoff with jitter (Amazon Builders' Library)](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): retry amplification across layers and jitter formulas.
- [RFC 9293: Transmission Control Protocol (IETF)](https://datatracker.ietf.org/doc/html/rfc9293): `TIME_WAIT` purpose and TCP connection teardown.
