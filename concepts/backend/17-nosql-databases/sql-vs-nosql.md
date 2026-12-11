---
title: "SQL vs NoSQL: when to use which"
track: backend
section: 17-nosql-databases
group: NoSQL Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# SQL vs NoSQL: when to use which

> **TL;DR:** Choose a relational database (PostgreSQL, MySQL, Oracle) by default: it handles related data, transactions across many rows, constraints and new queries you haven't thought of yet, and one primary server with read replicas is enough for most applications. Choose a NoSQL database when one need clearly dominates and the access patterns are known: very high write volume or always-on service across regions (key-value, wide-column), self-contained records of varied shape (document), many-hop relationships (graph), metrics over time (time-series), or a fast cache (in-memory key-value). Many real systems use both.

## Why it matters

The database is the hardest part of a system to change. Picking NoSQL "for scale" before you need it usually means giving up joins, transactions and flexible queries, and paying for that in application code for years. Picking a relational database for a workload it fits badly (billions of small writes spread across regions, deep graph traversals) means fighting it with caches, shards and copies.

"SQL or NoSQL, and why?" is one of the most common system design interview questions. A good answer names the access patterns, the consistency each operation needs and the expected scale. "NoSQL scales better" is not a good answer.

## How it works

### What the two names mean

**SQL** here means relational databases: data lives in tables of rows with a fixed set of typed columns, tables are linked by keys, and SQL queries join them. They are built for transactions that must be correct (ACID) and for queries written after the schema.

**NoSQL** is not one technology. Martin Fowler notes the term has no strong definition: it covers databases that don't use the relational model, are often open source, and are often built to run on clusters. They fall into families:

| Family | Data model | Examples |
|---|---|---|
| Key-value | A value looked up by its key | Redis, DynamoDB |
| Document | JSON-like documents, queried by their fields | MongoDB, CouchDB, Firebase |
| Wide-column | Rows grouped into partitions by a key, sorted inside each partition | Cassandra, ScyllaDB |
| Graph | Nodes and the relationships between them | Neo4j, AWS Neptune |
| Time-series | Timestamped points, appended in order | InfluxDB, TimescaleDB |

Key-value, document and wide-column stores are *aggregate-oriented*: each stores a self-contained unit of related data (an order with its lines) as one item, which maps simply to code and is easy to spread across servers. Graph databases go the other way and make relationships the main thing they store.

![Relational databases and the NoSQL families, with the design approach each one implies](diagrams/database-families.drawio.svg)

Notice that the families differ in what they are modelled around: relational around the data, aggregate stores around the queries, graphs around relationships, time-series around time.

### Compared

| | Relational (SQL) | NoSQL (typical; varies by family and product) |
|---|---|---|
| Data model | Tables, rows, typed columns, keys | Key-value pairs, documents, wide rows, graphs or time series |
| Schema | Enforced by the database (schema-on-write); changed with migrations | Flexible: items in one collection can differ; the schema lives in application code (schema-on-read). Some engines offer optional validation |
| Relationships | Foreign keys, joins in any direction | Embedded in the item or copied; joins are limited, slow or absent (graphs are the exception) |
| Queries | SQL: any filter, join, group or sort, including ones invented later | Fast for the access patterns the keys were designed for; other queries need new indexes, scans or copies of the data |
| Transactions | Multi-row, multi-table ACID transactions are normal | Atomic per item or partition; multi-item transactions exist in some (MongoDB, DynamoDB) with limits and extra cost; none across partitions in Cassandra |
| Consistency | Strong on the primary; read replicas may lag if replication is asynchronous | Often eventual by default, tunable per request (DynamoDB strong reads, Cassandra consistency levels) |
| Integrity rules | `NOT NULL`, `UNIQUE`, `CHECK`, foreign keys in the database | Mostly enforced by the application |
| Scaling writes | Scale up (a bigger server); scaling out needs partitioning or sharding work | Scale out by design: data is spread over many nodes by partition key |
| Scaling reads | Read replicas, caches | More nodes or replicas; reads by key stay fast as data grows |
| Availability | One primary; failover to a replica takes seconds to minutes | Many designs have no single primary (Cassandra) or are managed multi-zone (DynamoDB); some keep accepting writes when nodes fail |
| Changing requirements | Easy: add a column, an index or a query | Harder: a new access pattern can mean new indexes, new tables or a data backfill |
| Analytics and ad hoc questions | Strong: SQL is made for it | Weak: usually exported to a warehouse or search engine |
| Modelling approach | Normalise; design from the data | Denormalise; design from the queries |
| Tooling and skills | Decades of tools, ORMs, people who know SQL | Product-specific APIs, tools and query languages |
| Best known for | Business records: orders, payments, users, inventory | Scale, low latency at volume, flexible shapes, special data models |

### Partition, replicate, shard

Three words come up in every scaling discussion, and they do different jobs:

| | Partitioning | Replication | Sharding |
|---|---|---|---|
| What it does | Splits one big table into pieces inside one database server | Keeps copies of the same data on other servers | Splits the data across several servers by a shard key |
| Helps with | Pruning scans to recent data; dropping old data quickly | Scaling reads; failover when the primary dies | Scaling writes and storage beyond one server |
| Costs | Queries without the partition key read every piece | Asynchronous replicas lag, so reads can be stale; a replica is not a backup (a bad `DELETE` is copied too) | Joins, unique checks and transactions across shards get hard; moving data between shards is work |
| In relational databases | Built in | Built in | Done by the application or an extra layer |
| In distributed NoSQL databases | The partition key spreads data | Built in, usually several copies | Built in: it's how they scale |

### Why the differences exist

Most rows of the table come from one fact: **joins and transactions are cheap on one machine and expensive across many.**

1. A relational database keeps all data where one engine can lock rows, check constraints and join tables in a single transaction. That makes it correct and flexible, but its write capacity is bounded by its primary server.
2. Aggregate-oriented NoSQL databases spread data over many nodes by key. A request that touches one key goes to one node, so capacity grows by adding nodes. The price is that anything spanning keys (a join, a constraint, a transaction) would need several nodes to coordinate, so these databases limit it or leave it out. Cassandra, for example, has no joins, no foreign keys and no transactions across partitions.
3. Copies on several nodes must agree. Waiting for all of them is slow and fails when a node is down; answering from one is fast but may return stale data. Many NoSQL databases let you choose per request. In Cassandra, reads and writes that each reach a quorum (a majority of copies) overlap and see the latest write. DynamoDB reads are eventually consistent by default; strongly consistent reads cost twice as much, and reads from global secondary indexes are always eventual. The CAP theorem states the hard case: when the network splits the copies apart, a distributed database must either refuse some requests (keeping consistency) or answer with possibly stale data (keeping availability). Splits can't be designed away, so "consistent and available" only exists on a single server. A payment ledger should refuse; a social feed can show slightly old posts.
4. A fixed schema lets the database check and optimise every row; a flexible schema lets each item have its own shape, so the checks move into code.

### When to use which

![A decision flow: transactions across records, unstable queries or a single server's load point to SQL; massive scale and special shapes point to NoSQL families](diagrams/sql-or-nosql-decision.drawio.svg)

Notice that most paths end at a relational database. NoSQL is picked when a specific need dominates, not by default.

**Choose a relational database when:**

- Money, stock, bookings or anything else must stay correct across several records at once.
- The data is naturally related (customers, orders, products, invoices) and will be queried from many angles.
- The access patterns aren't fully known yet, or the product is still changing quickly.
- People will ask reporting and ad hoc questions.
- One primary plus read replicas can handle the write load, which covers most applications.

**Choose a NoSQL database when:**

| Need | Family | Why it fits |
|---|---|---|
| Very high write volume, many regions, always on, simple lookups by key | Wide-column (Cassandra) or managed key-value (DynamoDB) | Scales out by partition key; no single primary to fail |
| Self-contained records with varied fields, read and written as a whole | Document (MongoDB) | One document per record; no join to rebuild it; flexible fields |
| Caching, sessions, rate-limit counters, leaderboards, short-lived data | In-memory key-value (Redis), next to a main database | Sub-millisecond reads, rich data structures, expiry built in |
| Many-hop relationships: social graphs, recommendations, fraud rings, permissions | Graph (Neo4j, Neptune) | Follows relationships directly instead of one join per hop |
| Metrics, IoT readings, monitoring data | Time-series (InfluxDB, TimescaleDB) | Fast appends, roll-ups and retention by time |

### Workloads and good fits

| Workload | Good fit | Why |
|---|---|---|
| Payments, ledgers, orders, inventory | Relational | Multi-row transactions and constraints |
| User accounts and permissions | Relational | Related data, uniqueness, many query angles |
| Product catalogue with varied attributes | Relational with a JSON column, or document | Shared fields as columns, the rest flexible |
| Shopping cart, user session | Key-value (Redis or DynamoDB) | Read and written by one key, can expire |
| Chat messages, activity feeds at large scale | Wide-column or DynamoDB | Append-heavy, read by conversation or user, newest first |
| Leaderboard | Redis sorted set | Ranking by score is a built-in operation |
| Friend suggestions, fraud detection | Graph | Multi-hop traversal |
| Server metrics, sensor data | Time-series | Time-ordered appends, downsampling, retention |
| Full-text search | Search engine (Elasticsearch), fed from the main database | `LIKE '%phone%'` can't use a B-tree index, so it scans every row, and it returns matches with no ranking. A search engine ranks by relevance, tolerates typos and returns the best 20 fast |
| Analytics over billions of rows | Columnar analytics database (ClickHouse) or a warehouse | Scans and aggregates columns fast |

### Common myths

| Myth | Reality |
|---|---|
| "NoSQL is schemaless." | The schema still exists, in the code that reads the data. MongoDB, for example, supports schema validation rules that reject invalid documents. |
| "NoSQL has no transactions." | MongoDB has multi-document ACID transactions (by default a transaction must finish in under a minute). DynamoDB transactions group up to 100 actions, at most 4 MB in total. Cassandra offers only single-partition lightweight transactions. |
| "SQL doesn't scale." | Read replicas, partitioning, caching and sharding take relational databases very far, and distributed SQL databases scale writes across nodes too. Most applications never outgrow one well-tuned primary. |
| "NoSQL is faster." | Only for the access patterns it was modelled for. An unplanned query (a scan, a filter on an unindexed field) can be far slower than in SQL. |
| "You have to pick one." | Many systems use a relational database as the source of truth and add Redis, a search engine or a NoSQL store for specific needs. |

### The middle ground

The line between the two keeps moving:

- **SQL databases store documents.** PostgreSQL's `jsonb`, MySQL's `JSON` and Oracle's JSON type let one row hold flexible attributes, indexed and queried, next to normal constrained columns. For "mostly relational, a bit flexible", this often removes the reason to add a document database.
- **NoSQL databases added SQL-like features.** MongoDB added multi-document transactions and schema validation; DynamoDB added transactions; Cassandra's query language, CQL, looks like SQL.
- **Polyglot persistence.** Use more than one store, each for what it does best, with clear boundaries. Each store you add brings its own operations, monitoring, backups and skills to learn, so add one only for a real need.
- **Database per service.** In a microservices system, each service owns its data, and other services reach it only through its API or its events, never by querying its tables. Each service can then pick the database that fits it and change its schema on its own. The price: no joins or transactions across services, so cross-service workflows use events and sagas, and screens that combine data keep their own read copies.

## In practice

A typical online shop ends up with several stores:

| Data | Store | Reason |
|---|---|---|
| Users, orders, payments, stock | PostgreSQL (or MySQL, Oracle) | Must stay correct together; many queries and reports |
| Sessions, carts, rate limits | Redis | Fast, short-lived, read by key |
| Product search | Elasticsearch, synced from the database | Full-text relevance and filters |
| Order events | Kafka | Other services react to changes |

The main database stays the source of truth; the others are copies or temporary data that can be rebuilt.

Questions to answer before choosing:

1. What are the main reads and writes, how many per second now and in two years, and is the workload read-heavy or write-heavy?
2. How big is the data (item count times item size), and does the part that's read often fit in one server's memory?
3. Which operations must change several records all or nothing?
4. Which reads must see the latest write, and which can be a little stale?
5. Will people ask new questions of this data that you can't predict today?
6. Does the data have a natural key that every request uses?
7. What can the team run, monitor and back up well, and is there a managed service?

If the answers are "moderate load, several transactional operations, new questions likely", that's a relational database. If they're "huge load, one key per request, stale reads fine", that's a key-value or wide-column store.

## Pitfalls

- **Choosing NoSQL for scale you don't have.** You pay the cost (no joins, limited transactions, query-first modelling) from day one, and the benefit only arrives at a scale most products never reach.
- **Choosing a query-first store while the product is still changing.** In DynamoDB or Cassandra, each new access pattern can mean a new index, a new table or a backfill.
- **Assuming reads are strongly consistent.** DynamoDB's default reads, its global secondary indexes, Cassandra at consistency `ONE` and asynchronous SQL replicas can all return stale data. A user who saves a profile and reloads it may see the old one. Read your own writes from the primary, or request a strong read.
- **Building a relational model inside a document database.** Many small collections joined in code give you the downsides of both: no database joins and no foreign keys.
- **Hiding relational data in JSON blobs.** Putting everything in one JSON column in PostgreSQL or MySQL gives up the types, constraints and indexes that are the reason to use a relational database.

## Self-check

1. Why do most NoSQL databases limit joins and transactions across items? Answer in terms of how data is spread out.
2. A team says "we'll use MongoDB because it scales and SQL doesn't." What questions would you ask them?
3. A banking ledger and a chat app's message history: which database family fits each, and why?
4. In Cassandra with a replication factor of 3, why do quorum reads plus quorum writes give up-to-date reads?
5. A product catalogue has 30 shared fields and hundreds of category-specific attributes. What would you choose, and how?
6. Your app uses DynamoDB. A user updates their address and immediately sees the old one. Why, and how do you fix it?
7. Name three things you give up when moving from PostgreSQL to Cassandra, and what you gain.
8. Your orders table is slow. A colleague proposes "partitioning, replication or sharding" as if they were the same. What does each fix, and which would you try first?

<details>
<summary>Answers</summary>

1. They spread data over many nodes by key, so one request normally goes to one node. A join, constraint or transaction across items would make several nodes coordinate, which is slow and fails when any of them is unreachable, so the database limits or omits it.
2. What are the access patterns and expected load? Which operations need multi-record transactions? Do you need ad hoc or reporting queries? Is one PostgreSQL primary with replicas really too small? Has the team modelled the data around queries? The answer may still be MongoDB, but "SQL doesn't scale" isn't the reason.
3. The ledger: relational, because every transfer changes several rows that must stay consistent, and auditors ask ad hoc questions. Chat history at scale: wide-column (Cassandra) or DynamoDB, partitioned by conversation and sorted by time, because it's append-heavy, read by one key, and doesn't need cross-conversation transactions. At small scale, PostgreSQL handles chat fine too.
4. A quorum is 2 of 3 replicas. Any 2 replicas that acknowledged the write and any 2 that answer the read must share at least one replica (2 + 2 > 3), so the read sees the latest write.
5. A relational table with the shared fields as typed columns and the category-specific attributes in a JSON column (`jsonb` with a GIN index in PostgreSQL), or a document database if records are almost always read whole and rarely joined. The relational option keeps constraints and SQL for reporting.
6. DynamoDB reads are eventually consistent by default, and reads from a global secondary index always are. Read the item with `ConsistentRead` from the base table after a write, or return the updated item from the write itself and show that.
7. You give up joins, foreign keys and transactions across partitions (and ad hoc queries). You gain writes that scale by adding nodes, no single primary, multi-data-centre replication and consistency you can tune per request.
8. Partitioning splits the table on one server, so queries that filter on the partition key (usually a date) read less and old data drops fast. Replication adds read copies and failover but doesn't speed up writes. Sharding spreads writes and storage over servers but makes cross-shard queries and transactions hard. First check indexes and the slow queries with `EXPLAIN`, then partition by date if most queries hit recent orders, add replicas for read load, and shard only when one primary can't take the writes.

</details>

## Related

- [Database design patterns: SQL and NoSQL](database-design-patterns.md): how to design inside each kind of database once it's chosen.
- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): how PostgreSQL, MySQL and Oracle differ inside.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): what relational transactions guarantee, which NoSQL databases offer only per item or with limits.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): how several stores in one system stay in sync through events.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): the database-per-service rule, polyglot persistence and cross-service consistency trade-offs.
- [Caching basics](../04-caching/caching-basics.md): caching patterns, TTLs, eviction and invalidation when pairing an in-memory cache with a primary database.
- Types of NoSQL databases and NoSQL databases compared (this section, not written yet): each family and product in depth.
- [Data replication](../16-scaling-databases/data-replication.md): primary-replica, multi-primary and leaderless replication, replication lag and read-after-write consistency.
- The CAP theorem (section 16, not written yet): why distributed copies force a choice between consistency and availability during a network partition.
- Search engines: Elasticsearch and Solr (section 14, not written yet): the store for full-text search.
- [Scaling from one server to millions of users](../../system-design/01-foundations/scaling-from-one-server-to-millions-of-users.md): choosing the database when it moves to its own server.
- [Key-value store](../../system-design/02-building-blocks/key-value-store.md): how a distributed key-value store works inside.

## References

- [What is a NoSQL database? (AWS)](https://aws.amazon.com/nosql/): NoSQL families, scale-out vs scale-up, and when relational databases fit.
- [NoSQL definition (Martin Fowler)](https://martinfowler.com/bliki/NosqlDefinition.html), [Aggregate oriented database](https://martinfowler.com/bliki/AggregateOrientedDatabase.html), [Polyglot persistence](https://martinfowler.com/bliki/PolyglotPersistence.html).
- MongoDB: [Transactions](https://www.mongodb.com/docs/manual/core/transactions/), [Transactions in production (runtime limit)](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/), [Schema validation](https://www.mongodb.com/docs/manual/core/schema-validation/), [Limits and thresholds](https://www.mongodb.com/docs/manual/reference/limits/).
- Amazon DynamoDB: [Read consistency](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html), [Transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transactions.html), [Transactions: how it works (100 actions, 4 MB)](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html).
- Apache Cassandra: [Architecture overview](https://cassandra.apache.org/doc/latest/cassandra/architecture/overview.html): what Cassandra does and doesn't support; [Dynamo](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html): replication, consistency levels and quorums.
- [High availability, load balancing and replication (PostgreSQL)](https://www.postgresql.org/docs/current/high-availability.html): synchronous vs asynchronous replicas and stale reads.
- [Comparison of B-tree and hash indexes (MySQL 8.4)](https://dev.mysql.com/doc/refman/8.4/en/index-btree-hash.html): why `LIKE` with a leading wildcard can't use an index.
- [Pattern: Database per service (microservices.io)](https://microservices.io/patterns/data/database-per-service.html): keeping each service's data private, and the drawbacks.
