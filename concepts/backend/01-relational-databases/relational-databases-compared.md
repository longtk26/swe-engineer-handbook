---
title: Relational databases compared
track: backend
section: 01-relational-databases
group: Relational Databases
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-06
---

# Relational databases compared

> **TL;DR:** PostgreSQL, MySQL and Oracle all speak SQL, but they solve the same core problems in different ways. They store rows differently (a heap plus separate indexes in PostgreSQL and Oracle, a table clustered by primary key in MySQL's InnoDB engine). They keep old row versions in different places: inside the table in PostgreSQL, in an undo log in InnoDB and Oracle. They pick different default isolation levels, lock differently, and plan queries with different join algorithms and plan caches. These differences explain most of the surprises you meet in production.

## Why it matters

The same application code behaves differently depending on the engine underneath:

- A transaction left open for an hour makes PostgreSQL tables grow, while MySQL's undo log grows instead.
- Reading the same row twice in one transaction returns a new value in PostgreSQL and the old one in MySQL, because their defaults differ.
- A failed schema change rolls back cleanly in PostgreSQL but is half applied in MySQL and Oracle.
- On the same data, one planner picks a hash join and another picks index lookups.

Knowing why lets you choose a database on its real trade-offs, read a query plan from any of them, and explain an incident instead of guessing.

## How it works

### The three at a glance

| Database | Licence | Runs as | Typical use |
|---|---|---|---|
| PostgreSQL | Open source, free | A server, one process per connection | The usual default for new backends; rich types (JSONB, arrays, ranges) and extensions such as PostGIS and pgvector |
| MySQL | Open-source Community Edition plus commercial editions (Oracle) | A server, one thread per connection | Web applications at very large scale |
| Oracle Database | Commercial, with a free edition | A server, a process per connection or a shared pool | Banks, governments and large enterprises |

MySQL stores data with the InnoDB engine by default, so "InnoDB" below means MySQL.

### Problem 1: where the rows live

A table is stored in one of two ways, and the choice shapes every index lookup.

- **Heap plus indexes.** Rows go wherever there is space. Every index, including the primary key, is a separate B-tree whose entries point to the row's physical location.
- **Clustered index.** The table *is* the primary-key B-tree: rows are stored in key order inside it. Every other (secondary) index stores the primary key, so a lookup through it searches the secondary index, then the primary-key tree.

| Database | Table storage | A secondary index points to |
|---|---|---|
| PostgreSQL | Heap | The row's physical location (`ctid`: page and slot) |
| InnoDB (MySQL) | Clustered on the primary key, always | The primary key value |
| Oracle | Heap by default; an *index-organized table* is an option | The row's physical address (`ROWID`) |

What follows from this:

- In InnoDB, a wide primary key is copied into every secondary index, so every index gets bigger.
- In InnoDB, random primary keys such as UUIDv4 insert rows all over the tree instead of appending at the end, which splits pages and wastes cache. Sequential keys (auto-increment, UUIDv7) avoid that.
- In a heap, a row that moves on update needs new index entries everywhere. PostgreSQL avoids this with *HOT* (heap-only tuple) updates: when no indexed column changes and the page has room, the new version stays on the same page and the indexes are left alone.

### Problem 2: keeping old versions (MVCC)

Readers and writers work at the same time. To avoid making readers wait for writers, most engines use *multiversion concurrency control* (MVCC): a write creates a new version of the row, and each reader sees the version that matches its snapshot. Where the old versions are kept is the biggest internal difference between these databases.

![Where each database keeps the older version of a row after UPDATE accounts SET balance = 80](diagrams/mvcc-row-versions.drawio.svg)

Notice that only PostgreSQL keeps both versions in the table itself, while MySQL and Oracle keep the newest row in place and the old value in an undo log.

- **PostgreSQL.** An `UPDATE` writes a complete new row version into the table and marks the old one dead by setting its `xmax` (the ID of the transaction that replaced it). Dead versions stay until `VACUUM` removes them; the *autovacuum* daemon runs it in the background. If vacuum can't keep up, or a long transaction stops it from removing versions that transaction might still need, tables and indexes *bloat*. Vacuum also *freezes* old rows so that the 32-bit transaction counter can wrap around safely.
- **InnoDB (MySQL).** The row is updated in place. Each row has a hidden transaction ID and a *roll pointer* to an undo record holding the previous values, and older versions are rebuilt from that chain when a reader needs them. A purge thread discards undo records once no transaction needs them. A long-running transaction makes the undo log grow and purge fall behind.
- **Oracle.** Also updates in place and writes old values to *undo segments*, which queries use to rebuild a consistent view. If a long report needs undo that has already been overwritten, it fails with a *snapshot too old* error; the undo retention setting controls how long undo is kept.

### Problem 3: isolation levels with the same names

The SQL standard names four isolation levels, but each engine implements them differently, and the defaults differ.

| Database | Default | Repeatable read is | Serializable is |
|---|---|---|---|
| PostgreSQL | Read committed | Snapshot isolation: a transaction sees one snapshot, and fails with a serialization error if it updates a row someone else changed | *Serializable Snapshot Isolation*: snapshot isolation plus checks that abort transactions forming anomalies |
| InnoDB (MySQL) | **Repeatable read** | Plain reads use the snapshot taken at the first read; locking reads and writes lock index ranges (gap and next-key locks) | Plain `SELECT` becomes `SELECT ... FOR SHARE` when autocommit is off |
| Oracle | Read committed | Not offered | A transaction-level snapshot; fails with `ORA-08177` if it changes a row changed after it began |

Two consequences you meet in real code:

- **MySQL defaults to a stronger level than the others.** Inside one transaction, a second read returns the same result as the first, even after another session commits a change (the [In practice](#in-practice) section shows this). Under PostgreSQL and Oracle defaults, the second read sees the new value.
- **"Serializable" doesn't promise the same thing everywhere.** PostgreSQL's level detects *write skew*: two transactions each read a condition, then each write something that breaks it. Oracle's serializable level is snapshot isolation and lets write skew through. Code that relies on serializable behaviour needs retry logic either way, because these levels work by aborting transactions.

PostgreSQL also accepts `READ UNCOMMITTED` but treats it as read committed. Oracle and PostgreSQL never return uncommitted data at all.

### Problem 4: locking

Even with MVCC, writes take locks, and the engines differ in how locks are stored and how far they spread.

| Database | Readers block writers? | Where row locks live |
|---|---|---|
| PostgreSQL | No | In the row itself (so `SELECT ... FOR UPDATE` writes to disk); no limit on rows locked |
| InnoDB | No, for plain reads | In memory, including *gap locks* on ranges between index entries |
| Oracle | No | In the data block (its interested transaction list) |

None of the three turns many row locks into one table lock (*lock escalation*), so a big update locks only the rows it touches.

- **Gap locks in InnoDB.** Under repeatable read, `UPDATE ... WHERE price BETWEEN 10 AND 20` with an index on `price` locks the range, not just the matching rows, so another session's `INSERT` into that range waits. This prevents *phantom rows*, but causes deadlocks that look impossible if you only think about rows.

### Problem 5: planning the query

Every engine here has a *cost-based optimizer*: it estimates the cost of many possible plans from table statistics and picks the cheapest. Statistics are refreshed with `ANALYZE` (PostgreSQL), `ANALYZE TABLE` (MySQL) or Oracle's automatic statistics jobs. Stale statistics are the most common reason for a sudden bad plan.

**Join algorithms.** For a join, the planner chooses an algorithm:

- **Nested loop:** for each row of the outer input, look up matching rows in the inner input, ideally through an index. Best when the outer side has few rows.
- **Hash join:** build a hash table from the smaller input, then scan the larger one and probe it. Best for large inputs joined on equality, without useful indexes.
- **Merge join:** walk two inputs that are already sorted on the join key, such as two indexes, side by side. Best when both sides come out sorted anyway, or the result must be sorted.

| Database | Nested loop | Hash join | Merge join | Also |
|---|---|---|---|---|
| PostgreSQL | Yes | Yes | Yes | Parallel workers for big scans and joins; a genetic search when a query joins many tables |
| MySQL | Yes | Yes | No | Prefers index lookups in a nested loop when an index fits; uses hash joins otherwise |
| Oracle | Yes | Yes | Yes | *Adaptive plans* switch method during execution |

**Plan caching and parameters.** Planning costs time, so engines reuse plans, and reuse brings a classic problem: a plan built for one parameter value can be bad for another (`WHERE status = 'pending'` matches 10 rows, `'done'` matches 10 million).

- **PostgreSQL** plans each statement on its own. A prepared statement runs with *custom* plans (built for the actual values) for its first five executions, then switches to a *generic* plan if that isn't estimated to be costlier. `plan_cache_mode` overrides the choice.
- **Oracle** shares cursors between sessions. It *peeks* at bind values on the first parse, so the first caller's values shape the plan everyone else reuses. *Adaptive cursor sharing* then marks cursors whose best plan depends on the value and builds extra plans when needed.
- **MySQL** has no shared plan cache like Oracle's; statements are optimized when they run.

**Hints.** Oracle and MySQL let you override the planner with hints (MySQL's go in `/*+ ... */` comments). PostgreSQL has no built-in hints on purpose: you fix the statistics, the indexes or the query instead (the `pg_hint_plan` extension adds hints if you must).

### Problem 6: schema changes inside transactions

| Database | DDL inside a transaction |
|---|---|
| PostgreSQL | Transactional: `CREATE`, `ALTER` and `DROP` roll back with everything else |
| MySQL | Each DDL statement commits the current transaction first; MySQL 8.4 adds many columns instantly (`ALGORITHM=INSTANT`) without rebuilding the table |
| Oracle | An implicit commit before and after every DDL statement |

In PostgreSQL, a deployment script that fails halfway leaves nothing behind. In MySQL and Oracle, the statements that already ran stay applied, so each step must be safe to rerun.

### Problem 7: durability, logs and replication

Every engine first writes changes to a sequential log, so a crash can be recovered by replaying it, and replication reuses that log.

| Database | Crash-recovery log | Replication built on it |
|---|---|---|
| PostgreSQL | Write-ahead log (WAL) | Streaming replication (ships WAL to standbys) and logical replication (publish and subscribe to table changes) |
| InnoDB | Redo log, plus a *doublewrite buffer* that protects against half-written pages | The binary log, a separate log of changes, feeds replicas |
| Oracle | Redo log | Data Guard standbys; RAC runs several servers on shared storage |

### All seven problems side by side

| Problem | PostgreSQL | InnoDB (MySQL) | Oracle |
|---|---|---|---|
| Table storage | Heap | Clustered on primary key | Heap (or index-organized) |
| Old versions | In the table, removed by VACUUM | Undo log, purge | Undo segments |
| Default isolation | Read committed | Repeatable read | Read committed |
| Readers block writers | No | No | No |
| Join algorithms | Loop, hash, merge | Loop, hash | Loop, hash, merge, adaptive |
| Plan reuse | Per prepared statement | None shared | Shared cursors |
| Transactional DDL | Yes | No | No |

### Choosing

1. **No strong reason otherwise:** PostgreSQL. It is free, strict about correctness, and its extensions cover maps, vectors and time series.
2. **Very high-volume, simple reads and writes by primary key, or a team with MySQL experience:** MySQL; the clustered primary key makes those lookups cheap.
3. **An Oracle shop with licences and DBAs in place:** Oracle.
4. **The company already runs one:** use it. The team's experience with its failure modes matters more than any feature table.

## In practice

All the output below is real, from PostgreSQL 18.6 and MySQL 8.4.13 run locally.

**MVCC in PostgreSQL.** Update a row, then look inside the table page with the `pageinspect` extension:

```sql
CREATE TABLE accounts (id int PRIMARY KEY, balance int);
INSERT INTO accounts VALUES (1, 100);
UPDATE accounts SET balance = 80 WHERE id = 1;

SELECT lp, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page('accounts', 0));
--  lp | t_xmin | t_xmax | t_ctid
-- ----+--------+--------+--------
--   1 |    766 |    767 | (0,2)     <- old version: replaced by transaction 767, points to slot 2
--   2 |    767 |      0 | (0,2)     <- new version: live
```

Both versions sit in the table. After `VACUUM accounts`, slot 1 no longer holds the old data: it becomes a redirect to slot 2. That's a HOT update, so the primary-key index still points to slot 1 and needed no new entry.

**Default isolation.** Session A reads a balance twice in one transaction. Between the reads, session B commits `UPDATE accounts SET balance = 80`:

```text
PostgreSQL (read committed)       MySQL (repeatable read)
first read   100                  first read   100
second read  80                   second read  100
```

**Same query, different plans.** The same 10,000 customers and 200,000 orders, with an index on `orders.customer_id`, and the same query:

```sql
SELECT c.country, sum(o.total)
FROM customers c JOIN orders o ON o.customer_id = c.id
GROUP BY c.country;
```

```text
PostgreSQL: EXPLAIN (COSTS OFF)
 Finalize GroupAggregate
   ->  Gather Merge                            (parallel workers)
         ->  Partial HashAggregate
               ->  Hash Join
                     Hash Cond: (o.customer_id = c.id)
                     ->  Parallel Seq Scan on orders o
                     ->  Hash
                           ->  Seq Scan on customers c

MySQL: EXPLAIN FORMAT=TREE
-> Aggregate using temporary table
    -> Nested loop inner join  (cost=72925 rows=205486)
        -> Table scan on c  (cost=1005 rows=10000)
        -> Index lookup on o using customer_id (customer_id=c.id)  (cost=5.14 rows=20.5)

MySQL, with the indexes ignored:
-> Inner hash join (o.customer_id = c.id)  (cost=200e+6 rows=205486)
    -> Table scan on o
    -> Hash
        -> Table scan on c
```

PostgreSQL scans both tables in parallel and hash-joins them. MySQL loops over customers and looks up each one's orders through the index, and only falls back to a hash join when no index fits. Ask PostgreSQL for the result sorted by customer and it uses its third strategy, a merge join over two indexes:

```text
 Merge Join
   Merge Cond: (c.id = o.customer_id)
   ->  Index Only Scan using customers_pkey on customers c
   ->  Index Scan using orders_customer_id_idx on orders o
```

To read plans yourself, use `EXPLAIN ANALYZE` in PostgreSQL and MySQL, and `DBMS_XPLAN` in Oracle.

## Pitfalls

- **Testing on a different engine than production.** Locking, isolation, types and planner behaviour all differ, so tests pass and production fails. Run integration tests against the same engine and major version as production.
- **Leaving transactions open.** An idle transaction blocks VACUUM in PostgreSQL and purge in InnoDB, and holds locks everywhere. Keep transactions short, and never wait on a user or an HTTP call inside one.
- **Assuming the same isolation behaviour after a move.** Code written for MySQL's repeatable read can see changing data on PostgreSQL's read committed, and the reverse. Set the isolation level you need explicitly.
- **Random UUIDs as InnoDB primary keys.** They scatter inserts across the clustered index. Use sequential IDs or UUIDv7.
- **Blaming the database for one bad plan.** Check statistics and parameter-sensitive plans first; the engine usually had the wrong estimate, not the wrong algorithm.

## Self-check

1. Your PostgreSQL table keeps growing although the row count is stable, and an analytics session has had a transaction open since yesterday. What's happening?
2. Why does a wide primary key make every index bigger in MySQL but not in PostgreSQL?
3. A transaction reads a row, another session commits a change to it, and the first transaction reads it again. What does it see on PostgreSQL and on MySQL with default settings, and why?
4. Under MySQL's default isolation, a session runs `UPDATE ... WHERE price BETWEEN 10 AND 20`, and another session's `INSERT` of a row with price 15 waits, although no existing row was changed. Why?
5. When would a planner choose a hash join over a nested loop?
6. An Oracle query is fast for most customers but very slow for one big customer, depending on who ran it first. What's going on?
7. A deployment script creates a table, then fails on the next statement. What state is the database in on PostgreSQL, and on MySQL?

<details>
<summary>Answers</summary>

1. Every update and delete leaves a dead row version in the table, and VACUUM can't remove versions that the open transaction might still need to see. The table and its indexes bloat until that transaction ends and vacuum catches up.
2. InnoDB secondary indexes store the primary key as the pointer to the row, so a wide key is copied into each index. PostgreSQL indexes store a small physical row location (`ctid`) instead.
3. PostgreSQL (read committed) sees the new value, because each statement takes a fresh snapshot. MySQL (repeatable read) sees the old value, because consistent reads reuse the snapshot from the transaction's first read.
4. Under repeatable read, InnoDB locks the index range the `UPDATE` scanned (gap and next-key locks), not only the matching rows. That stops phantom rows appearing in the range, so the insert into it waits until the first transaction ends.
5. For large inputs joined on equality with no useful index, building a hash table once beats one index lookup per row. With few outer rows and an index on the inner side, a nested loop wins.
6. Bind peeking: Oracle built the shared cursor's plan from the first caller's bind values and reused it for everyone. A plan suited to a small customer is wrong for a big one, or the reverse. Adaptive cursor sharing notices this and builds extra plans for the values that need them.
7. PostgreSQL has transactional DDL, so if the script ran in one transaction, the rollback removes the new table too. MySQL committed when it ran `CREATE TABLE`, so the table stays and the script must be safe to rerun.

</details>

## Related

- [The N+1 problem](n-plus-one-problem.md): what the planner can't fix, because the application sends too many queries.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): what a transaction guarantees, independent of the engine, and how to write safely under concurrency.
- [Database indexes](../16-scaling-databases/database-indexes.md): B-trees, composite column order, covering and partial indexes, write costs and query plans.
- [Data replication](../16-scaling-databases/data-replication.md): copying data to other servers, sync vs async trade-offs, replication lag and failover.
- [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md): when a non-relational database fits better.
- [Fresher basics mid-level engineers forget](../19-interview-questions/fresher-basics-mid-engineers-forget.md): interview traps on SQL execution order and three-valued `NULL` logic.
- [Concurrency, transactions and data consistency](../19-interview-questions/concurrency-and-data-consistency.md): senior interview scenarios on MVCC, `SKIP LOCKED` and lost updates.

## References

- PostgreSQL: [Concurrency control: introduction](https://www.postgresql.org/docs/current/mvcc-intro.html), [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [Routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html), [Heap-only tuples](https://www.postgresql.org/docs/current/storage-hot.html), [Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html), [Planner/optimizer](https://www.postgresql.org/docs/current/planner-optimizer.html), [PREPARE (custom and generic plans)](https://www.postgresql.org/docs/current/sql-prepare.html), [How parallel query works](https://www.postgresql.org/docs/current/how-parallel-query-works.html), [How connections are established](https://www.postgresql.org/docs/current/connect-estab.html), [Logical replication](https://www.postgresql.org/docs/current/logical-replication.html).
- [Transactional DDL in PostgreSQL: a competitive analysis (PostgreSQL wiki)](https://wiki.postgresql.org/wiki/Transactional_DDL_in_PostgreSQL:_A_Competitive_Analysis): how other databases handle DDL in transactions.
- MySQL 8.4: [InnoDB multi-versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html), [Isolation levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html), [Clustered and secondary indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html), [Hash joins](https://dev.mysql.com/doc/refman/8.4/en/hash-joins.html), [Nested-loop joins](https://dev.mysql.com/doc/refman/8.4/en/nested-loop-joins.html), [Statements that cause an implicit commit](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html), [Online DDL operations](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html), [Doublewrite buffer](https://dev.mysql.com/doc/refman/8.4/en/innodb-doublewrite-buffer.html), [Optimizer hints](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html), [Connection interfaces](https://dev.mysql.com/doc/refman/8.4/en/connection-interfaces.html).
- Oracle Database 23: [Data concurrency and consistency](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/data-concurrency-and-consistency.html), [Transactions](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/transactions.html), [Indexes and index-organized tables](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/indexes-and-index-organized-tables.html), [Joins](https://docs.oracle.com/en/database/oracle/oracle-database/23/tgsql/joins.html), [Cursor sharing and adaptive cursor sharing](https://docs.oracle.com/en/database/oracle/oracle-database/23/tgsql/improving-rwp-cursor-sharing.html), [Process architecture](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/process-architecture.html).
