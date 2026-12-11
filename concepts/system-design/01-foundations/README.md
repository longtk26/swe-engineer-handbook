---
title: 01 Foundations
track: system-design
---

# 01 Foundations

Every design, from a rate limiter to a video platform, is built the same way: agree on what's needed, size it with rough numbers, start from a standard architecture, then go deep on the hard parts. This section covers those three habits first, so the building blocks and case studies after it can focus on what makes each design different.

![The four steps of a design interview, and the page that prepares each one: estimation for scoping, scaling for the high-level design, and the building blocks and Backend pages for the deep dive](diagrams/foundations-map.drawio.svg)

The framework page covers all four steps; the other two pages give you what you need for steps 1 and 2, and the rest of the track fills step 3.

## Concepts

Read in this order: scaling first, for the architecture most designs start from; then estimation; then the framework, which puts both to work in an interview.

### Foundations

| Concept | Status | In one line |
|---|---|---|
| [Scaling from one server to millions of users](scaling-from-one-server-to-millions-of-users.md) | 📝 draft | The path from one box to many data centres, one bottleneck at a time, and what each step costs |
| [Back-of-the-envelope estimation](back-of-the-envelope-estimation.md) | 📝 draft | Powers of two, latency and availability numbers, and how to work out QPS, storage and bandwidth |
| [A framework for system design interviews](a-framework-for-system-design-interviews.md) | 📝 draft | The four steps of a 45-minute design interview, their time budget, and what interviewers look for |

### Covered in the Backend track

| Concept | In one line |
|---|---|
| [Caching basics](../../backend/04-caching/caching-basics.md) | Cache patterns, invalidation, TTLs and the ways a cache fails under load |
| [Data replication](../../backend/16-scaling-databases/data-replication.md) | Primaries and replicas, replication lag and failover |
| Sharding (Backend 16, not written yet) | Shard keys, resharding and hot keys |
| [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md) | Queues between producers and workers, and event streams |

## Before this section

- [Backend](../../backend/): how the parts of these designs work on their own: databases, caching, replication, message brokers.

## After this section

- [02 Building blocks](../02-building-blocks/): a rate limiter, consistent hashing, a key-value store and a unique ID generator.
