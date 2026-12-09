---
title: 12 Message Brokers
track: backend
roadmap: https://roadmap.sh/backend
---

# 12 Message Brokers

Once a system has several services, they need a way to hand off work and announce changes without waiting on each other. A message broker does that: producers send messages, the broker keeps them, and consumers process them at their own pace. This section covers the two shapes a broker takes, queues and event streams, the delivery and ordering guarantees they give, and then how Kafka and RabbitMQ differ.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### Message Brokers

| Concept | Status | In one line |
|---|---|---|
| [Message brokers: queues and event streams](message-brokers-queues-and-event-streams.md) | ✅ approved | Queues vs logs, delivery guarantees, ordering per key, idempotent consumers, dead-letter queues and the outbox |
| Kafka and RabbitMQ compared | ⬜ not-started | How the two main brokers store, route and deliver messages differently |

Suggested reading order: message brokers: queues and event streams → Kafka and RabbitMQ compared.

## Before this section

- [DevOps 15 Container Orchestration](../../devops/15-container-orchestration/): packaging and running the services that produce and consume messages.

## After this section

- [13 Architectural Patterns](../13-architectural-patterns/): monoliths, microservices and the event-driven designs that brokers make possible.
