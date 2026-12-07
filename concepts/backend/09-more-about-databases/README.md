---
title: 09 More about Databases
track: backend
roadmap: https://roadmap.sh/backend
---

# 09 More about Databases

Knowing how a database works inside is half the job; the other half is using it safely from application code. This section covers what a transaction guarantees and how to keep data correct when many requests and workers write at once, how ORMs map code to tables, how to design tables without duplicated data, how databases fail, and how to find slow queries.

## Concepts

### More about Databases

| Concept | Status | In one line |
|---|---|---|
| ORMs | ⬜ not-started | Mapping objects in code to rows in tables, and what it hides |
| [Transactions and ACID](transactions-and-acid.md) | ✅ approved | All-or-nothing changes, isolation anomalies, locks, retries and exactly-once effects with idempotency keys |
| Normalisation | ⬜ not-started | Designing tables so each fact is stored once |
| Database failure modes | ⬜ not-started | What breaks in production databases, and how systems survive it |
| Profiling database performance | ⬜ not-started | Finding and fixing slow queries |

## Before this section

- [01 Relational Databases](../01-relational-databases/): how the main SQL databases store rows, keep old versions and lock.

## After this section

- 10 Testing (not written yet): checking that the code does what it should.
