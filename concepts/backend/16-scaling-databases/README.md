---
title: 16 Scaling Databases
track: backend
roadmap: https://roadmap.sh/backend
---

# 16 Scaling Databases

When a table grows from thousands of rows to tens of millions, queries slow down and one database server eventually runs out of CPU, memory or disk I/O. This section covers the four main levers for scaling relational databases in the order you usually reach for them: indexes first, then read replicas for read load and failover, sharding when one primary can no longer take the writes, and the CAP theorem that governs what distributed copies can guarantee during a network split.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### Scaling Databases

| Concept | Status | In one line |
|---|---|---|
| [Database indexes](database-indexes.md) | 📝 draft | How B-trees and specialized indexes speed up reads, slow down writes, and guide query plans |
| [Data replication](data-replication.md) | 📝 draft | Copying changes from a primary to read replicas, sync vs async, lag, read-after-write consistency and failover |
| Sharding | ⬜ not-started | Splitting a database horizontally across servers by shard key, and the trade-offs |
| The CAP theorem | ⬜ not-started | Consistency vs availability during a network partition, and what it means in practice |

Suggested reading order: database indexes → data replication → sharding → the CAP theorem.

## Before this section

- [01 Relational Databases](../01-relational-databases/): how PostgreSQL, MySQL and Oracle store rows, keep old versions, lock and plan queries.
- [09 More about Databases](../09-more-about-databases/): transactions, ACID and safe concurrent writes.

## After this section

- [17 NoSQL Databases](../17-nosql-databases/): when a non-relational data store fits the workload better.
- [18 Building for Scale](../18-building-for-scale/): observability and resilience patterns for traffic spikes and slow dependencies.
