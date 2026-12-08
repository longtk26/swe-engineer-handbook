---
title: 17 NoSQL Databases
track: backend
roadmap: https://roadmap.sh/backend
---

# 17 NoSQL Databases

Relational databases are the default, but not the only choice. NoSQL databases store data as key-value pairs, documents, wide rows, graphs or time series, and give up some of what SQL offers (joins, transactions across records, a fixed schema) in exchange for scaling out, low latency at volume, flexible shapes or a data model that fits the problem. This section covers when to pick which, how design differs in each world, the NoSQL families, and how the main products compare.

![Relational databases and the NoSQL families, with the design approach each one implies](diagrams/database-families.drawio.svg)

Each family is modelled around something different: relational around the data, key-value, document and wide-column around the queries, graphs around relationships, and time-series around time.

## Concepts

### NoSQL Databases

| Concept | Status | In one line |
|---|---|---|
| [SQL vs NoSQL: when to use which](sql-vs-nosql.md) | 📝 draft | What each kind gives up and gains, a comparison table, a decision flow and workload fits |
| Types of NoSQL databases | ⬜ not-started | Key-value, document, wide-column, graph and time-series databases in depth |
| [Database design patterns: SQL and NoSQL](database-design-patterns.md) | 📝 draft | Designing from the data vs from the queries: normal forms, table conventions, variants, RBAC, archiving, encrypted search; MongoDB, DynamoDB, Cassandra and graph patterns; pagination and feeds |
| NoSQL databases compared | ⬜ not-started | Redis, DynamoDB, MongoDB, Cassandra, Neo4j, ClickHouse and others side by side |

Suggested reading order: SQL vs NoSQL → types of NoSQL databases → database design patterns → NoSQL databases compared.

## Before this section

- [01 Relational Databases](../01-relational-databases/): how PostgreSQL, MySQL and Oracle work inside.
- [09 More about Databases](../09-more-about-databases/): transactions, ACID and safe concurrent writes.
- [16 Scaling Databases](../16-scaling-databases/): indexes, replication, sharding and the CAP theorem.

## After this section

- [18 Building for Scale](../18-building-for-scale/): observability and patterns that keep systems up under load.
