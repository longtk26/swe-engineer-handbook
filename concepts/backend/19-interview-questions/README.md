---
title: 19 Interview Questions
track: backend
roadmap: https://roadmap.sh/backend
---

# 19 Interview Questions

Mid-level backend engineers usually fail senior interviews in two opposite ways. On deep scenarios, they stop at the happy path instead of explaining failure modes and trade-offs. On warm-up questions, they stumble on basic SQL, HTTP, TCP or OS rules they have not touched directly since their junior years.

![Four areas of backend interview practice: fresher fundamentals feeding into concurrency, APIs and caching, and production reliability](diagrams/interview-prep-map.drawio.svg)

**In short:** strong answers above mid-level pair sharp fundamentals with three steps on every scenario — state the **invariant** that must hold, trace the **failure mode** that breaks it, and name the **trade-off** of your fix.

## Concepts

### Fundamentals

| Concept | Status | In one line |
|---|---|---|
| [Fresher basics mid-level engineers forget](fresher-basics-mid-engineers-forget.md) | 📝 draft | SQL execution order and NULLs, HTTP PUT vs PATCH, TCP flow vs congestion control, process vs thread switches, and hashing vs encryption |

### Above Mid-Level

| Concept | Status | In one line |
|---|---|---|
| [Concurrency, transactions and data consistency](concurrency-and-data-consistency.md) | 📝 draft | Lost updates, `SKIP LOCKED` queues, why distributed locks fail without fencing tokens, and outbox/saga consistency |
| [APIs, caching and scaling traps](apis-caching-and-scaling-traps.md) | 📝 draft | Idempotency keys, cache-aside stale races and stampedes, B-tree write amplification, PgBouncer, and hot shards |
| [Networking, OS and production reliability](networking-os-and-production-reliability.md) | 📝 draft | `TIME_WAIT` and file-descriptor exhaustion, HTTP/2 HoL blocking, stale DNS, Kubernetes `SIGTERM` races, and backpressure |

Suggested study loop: start with [Fresher basics mid-level engineers forget](fresher-basics-mid-engineers-forget.md) to close quick blind spots, then drill one senior page at a time using its **Self-check** section out loud before opening the answers.

## Before this section

- [18 Building for Scale](../18-building-for-scale/): observability, rate limiting and circuit breakers.

## After this section

- [System Design](../../system-design/): full end-to-end architecture interviews.
