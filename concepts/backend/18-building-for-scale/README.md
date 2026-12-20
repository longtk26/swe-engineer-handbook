---
title: 18 Building for Scale
track: backend
roadmap: https://roadmap.sh/backend
---

# 18 Building for Scale

A backend that works smoothly for a hundred users can fall apart under real traffic spikes, slow dependencies or partial outages. This section covers how to see what a system is doing in production through observability, and the resilience patterns — graceful degradation, throttling, backpressure and circuit breakers — that keep services standing when load or dependencies go wrong.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### Building For Scale

| Concept | Status | In one line |
|---|---|---|
| Building for scale | ⬜ not-started | Bottlenecks, horizontal vs vertical scaling and designing stateless services for growth |
| [Observability: instrumentation, monitoring and telemetry](observability.md) | 📝 draft | Structured logs, metrics, distributed traces, OpenTelemetry, Golden Signals, SLOs and incident debugging |

### Mitigation Strategies

| Concept | Status | In one line |
|---|---|---|
| Graceful degradation | ⬜ not-started | Serving reduced functionality instead of failing completely when a dependency breaks |
| [Throttling and rate limiting](throttling-and-rate-limiting.md) | 📝 draft | Capping request rates per client or tenant to protect shared capacity |
| Backpressure and load shifting | ⬜ not-started | Slowing producers or shedding excess work when consumers fall behind |
| [Circuit breakers](circuit-breakers.md) | 📝 draft | Stopping calls to a failing dependency fast with timeouts, backoff retries and fail-fast state transitions |

Suggested reading order: building for scale → observability → graceful degradation → throttling and rate limiting → backpressure and load shifting → circuit breakers.

## Before this section

- [12 Message Brokers](../12-message-brokers/): async queues and streams where trace propagation, lag monitoring and backpressure show up.
- [16 Scaling Databases](../16-scaling-databases/): indexes, replication, sharding and the CAP theorem.
- [17 NoSQL Databases](../17-nosql-databases/): choosing and modelling data stores built for scale.

## After this section

- [19 Interview Questions](../19-interview-questions/): above-mid-level backend interview traps plus fresher fundamentals mid-level engineers forget.
- DevOps 16 Observability (not written yet): comparing Prometheus, Jaeger, OpenTelemetry, Datadog and other observability tools in production.
