---
title: 13 Architectural Patterns
track: backend
roadmap: https://roadmap.sh/backend
---

# 13 Architectural Patterns

Once a backend grows past a few endpoints, how you split the code, deploy it and wire services together shapes both team speed and production reliability. This section covers choosing between modular monoliths, SOA and microservices, running code on serverless platforms, offloading cross-cutting networking to a service mesh, and applying twelve-factor app habits so services stay portable and easy to operate.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### Architectural Patterns

| Concept | Status | In one line |
|---|---|---|
| [Monoliths, SOA and microservices](monoliths-soa-and-microservices.md) | 📝 draft | Modular monoliths vs SOA vs microservices, database per service, sagas, operational costs and Strangler Fig migration |
| Serverless | ⬜ not-started | Running code as managed functions or scale-to-zero containers, cold starts and event-driven limits |
| Service mesh | ⬜ not-started | Sidecar proxies for mTLS, traffic routing, retries and observability across services |
| Twelve-factor apps | ⬜ not-started | Config in environment variables, stateless processes, log streams and dev/prod parity |

Suggested reading order: monoliths, SOA and microservices → serverless → service mesh → twelve-factor apps.

## Before this section

- [09 More about Databases](../09-more-about-databases/): local ACID transactions and why they stop working across separate service databases.
- [12 Message Brokers](../12-message-brokers/): queues, event streams and the transactional outbox that loosely coupled services rely on.

## After this section

- 14 Search Engines (not written yet): adding dedicated full-text search alongside your primary data stores.
- [18 Building for Scale](../18-building-for-scale/): observability, throttling and circuit breakers needed once services talk over a network.
