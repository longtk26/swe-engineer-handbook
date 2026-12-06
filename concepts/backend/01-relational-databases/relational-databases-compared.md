---
title: Relational databases compared
track: backend
section: 01-relational-databases
group: Relational Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed: 2026-12-04
---

# Relational databases compared

> **TL;DR:** PostgreSQL, MySQL, MariaDB, SQL Server, Oracle and SQLite all speak SQL, but they solve the same core problems in different ways. They store rows differently (a heap plus separate indexes in PostgreSQL and Oracle, a table clustered by primary key in InnoDB and SQL Server). They keep old row versions in different places: inside the table in PostgreSQL, in an undo log in InnoDB and Oracle, in a version store in SQL Server, and not at all in SQLite, which lets only one writer in at a time. They pick different default isolation levels, lock differently, and plan queries with different join algorithms and plan caches. These differences explain most of the surprises you meet in production.

## Why it matters

The same application code behaves differently depending on the engine underneath:

- A transaction left open for an hour makes PostgreSQL tables grow, while MySQL's undo log grows instead.
- A long report blocks writers in SQL Server's default mode, but not in PostgreSQL.
- Reading the same row twice in one transaction returns a new value in PostgreSQL and the old one in MySQL, because their defaults differ.
- A failed schema change rolls back cleanly in PostgreSQL but is half applied in MySQL and Oracle.
- On the same data, one planner picks a hash join and another picks index lookups.

Knowing why lets you choose a database on its real trade-offs, read a query plan from any of them, and explain an incident instead of guessing.

## How it works

### The six at a glance

| Database | Licence | Runs as | Typical use |
|---|---|---|---|
| PostgreSQL | Open source, free | A server, one process per connection | The usual default for new backends; rich types (JSONB, arrays, ranges) and extensions such as PostGIS and pgvector |
| MySQL | Open-source Community Edition plus commercial editions (Oracle) | A server, one thread per connection | Web applications at very large scale |
| MariaDB | Open source, free | A server, a fork of MySQL by its original developers | Teams that want a community-run MySQL; compatibility with MySQL shrinks with each version |
| SQL Server | Commercial, with free Express and Developer editions | A server, on Windows or Linux | Companies built on .NET and Azure |
| Oracle Database | Commercial, with a free edition | A server, a process per connection or a shared pool | Banks, governments and large enterprises |
| SQLite | Public domain | A library inside your app, one file on disk | Mobile and desktop apps, embedded devices, tests, small sites |

MySQL and MariaDB both store data with the InnoDB engine by default, so everything below about InnoDB applies to both.

### Problem 1: where the rows live

A table is stored in one of two ways, and the choice shapes every index lookup.

- **Heap plus indexes.** Rows go wherever there is space. Every index, including the primary key, is a separate B-tree whose entries point to the row's physical location.
- **Clustered index.** The table *is* the primary-key B-tree: rows are stored in key order inside it. Every other (secondary) index stores the primary key, so a lookup through it searches the secondary index, then the primary-key tree.

| Database | Table storage | A secondary index points to |
|---|---|---|
| PostgreSQL | Heap | The row's physical location (`ctid`: page and slot) |
| InnoDB (MySQL, MariaDB) | Clustered on the primary key, always | The primary key value |
| SQL Server | Clustered index if you create one (usually the primary key), otherwise a heap | The clustering key, or a row ID for a heap |
| Oracle | Heap by default; an *index-organized table* is an option | The row's physical address (`ROWID`) |
| SQLite | A B-tree keyed by the 64-bit `rowid`; `INTEGER PRIMARY KEY` becomes that rowid | The rowid |

What follows from this:

- In InnoDB, a wide primary key is copied into every secondary index, so every index gets bigger.
- In InnoDB, random primary keys such as UUIDv4 insert rows all over the tree instead of appending at the end, which splits pages and wastes cache. Sequential keys (auto-increment, UUIDv7) avoid that.
- In a heap, a row that moves on update needs new index entries everywhere. PostgreSQL avoids this with *HOT* (heap-only tuple) updates: when no indexed column changes and the page has room, the new version stays on the same page and the indexes are left alone.

### Problem 2: keeping old versions (MVCC)

Readers and writers work at the same time. To avoid making readers wait for writers, most engines use *multiversion concurrency control* (MVCC): a write creates a new version of the row, and each reader sees the version that matches its snapshot. Where the old versions are kept is the biggest internal difference between these databases.

![Where each database keeps the older version of a row after UPDATE accounts SET balance = 80](diagrams/mvcc-row-versions.drawio.svg)

Notice that only PostgreSQL keeps both versions in the table itself, while the others keep the newest row in place and the old value somewhere else.

- **PostgreSQL.** An `UPDATE` writes a complete new row version into the table and marks the old one dead by setting its `xmax` (the ID of the transaction that replaced it). Dead versions stay until `VACUUM` removes them; the *autovacuum* daemon runs it in the background. If vacuum can't keep up, or a long transaction stops it from removing versions that transaction might still need, tables and indexes *bloat*. Vacuum also *freezes* old rows so that the 32-bit transaction counter can wrap around safely.
- **InnoDB (MySQL, MariaDB).** The row is updated in place. Each row has a hidden transaction ID and a *roll pointer* to an undo record holding the previous values, and older versions are rebuilt from that chain when a reader needs them. A purge thread discards undo records once no transaction needs them. A long-running transaction makes the undo log grow and purge fall behind.
- **Oracle.** Also updates in place and writes old values to *undo segments*, which queries use to rebuild a consistent view. If a long report needs undo that has already been overwritten, it fails with a *snapshot too old* error; the undo retention setting controls how long undo is kept.
- **SQL Server.** By default it doesn't keep versions: it uses locks, so readers wait for writers. With the `READ_COMMITTED_SNAPSHOT` option (RCSI) or the `SNAPSHOT` isolation level turned on, old versions go to a *version store*: in `tempdb`, or inside the database itself when Accelerated Database Recovery (ADR) is on. RCSI is on by default in Azure SQL Database.
- **SQLite.** No row versions at all. In its default rollback-journal mode, a writer briefly locks the whole file. In WAL mode, new pages are appended to a separate write-ahead log; each reader sees the database file plus the log up to the point where its transaction began, and a *checkpoint* later copies the pages back into the file.

### Problem 3: isolation levels with the same names

The SQL standard names four isolation levels, but each engine implements them differently, and the defaults differ.

| Database | Default | Repeatable read is | Serializable is |
|---|---|---|---|
| PostgreSQL | Read committed | Snapshot isolation: a transaction sees one snapshot, and fails with a serialization error if it updates a row someone else changed | *Serializable Snapshot Isolation*: snapshot isolation plus checks that abort transactions forming anomalies |
| InnoDB (MySQL, MariaDB) | **Repeatable read** | Plain reads use the snapshot taken at the first read; locking reads and writes lock index ranges (gap and next-key locks) | Plain `SELECT` becomes `SELECT ... FOR SHARE` when autocommit is off |
| SQL Server | Read committed (with locks, or with versions under RCSI) | Holds shared locks until commit | Range locks; `SNAPSHOT` is a separate, version-based level |
| Oracle | Read committed | Not offered | A transaction-level snapshot; fails with `ORA-08177` if it changes a row changed after it began |
| SQLite | Serializable | (not separate) | Writes are literally serialized: one writer at a time |

Two consequences you meet in real code:

- **MySQL defaults to a stronger level than the others.** Inside one transaction, a second read returns the same result as the first, even after another session commits a change (the [In practice](#in-practice) section shows this). Under PostgreSQL, SQL Server and Oracle defaults, the second read sees the new value.
- **"Serializable" doesn't promise the same thing everywhere.** PostgreSQL's level detects *write skew*: two transactions each read a condition, then each write something that breaks it. Oracle's serializable level is snapshot isolation and lets write skew through. Code that relies on serializable behaviour needs retry logic either way, because these levels work by aborting transactions.

PostgreSQL also accepts `READ UNCOMMITTED` but treats it as read committed. Oracle and PostgreSQL never return uncommitted data at all.

### Problem 4: locking

Even with MVCC, writes take locks, and the engines differ in how locks are stored and how far they spread.

| Database | Readers block writers? | Where row locks live | Lock escalation |
|---|---|---|---|
| PostgreSQL | No | In the row itself (so `SELECT ... FOR UPDATE` writes to disk); no limit on rows locked | Never |
| InnoDB | No, for plain reads | In memory, including *gap locks* on ranges between index entries | No |
| SQL Server | **Yes** by default (shared locks); no under RCSI | In a lock manager in memory | Yes: one statement holding about 5,000 locks on a table escalates to a table lock |
| Oracle | No | In the data block (its interested transaction list) | Never |
| SQLite | During a write, yes (one writer at a time) | A lock on the whole database file | Not applicable |

- **Gap locks in InnoDB.** Under repeatable read, `UPDATE ... WHERE price BETWEEN 10 AND 20` with an index on `price` locks the range, not just the matching rows, so another session's `INSERT` into that range waits. This prevents *phantom rows*, but causes deadlocks that look impossible if you only think about rows.
- **Escalation in SQL Server.** A batch job that updates many rows can suddenly lock the whole table and stall everything else. Updating in smaller batches avoids it.
- **SQLite's single writer.** A transaction that starts by reading and later writes may fail with `SQLITE_BUSY` if another connection is writing. `BEGIN IMMEDIATE` takes the write lock up front.

### Problem 5: planning the query

Every engine here has a *cost-based optimizer*: it estimates the cost of many possible plans from table statistics and picks the cheapest. Statistics are refreshed with `ANALYZE` (PostgreSQL, SQLite), `ANALYZE TABLE` (MySQL, MariaDB), `UPDATE STATISTICS` (SQL Server) or Oracle's automatic statistics jobs. Stale statistics are the most common reason for a sudden bad plan.

**Join algorithms.** For a join, the planner chooses an algorithm:

- **Nested loop:** for each row of the outer input, look up matching rows in the inner input, ideally through an index. Best when the outer side has few rows.
- **Hash join:** build a hash table from the smaller input, then scan the larger one and probe it. Best for large inputs joined on equality, without useful indexes.
- **Merge join:** walk two inputs that are already sorted on the join key, such as two indexes, side by side. Best when both sides come out sorted anyway, or the result must be sorted.

| Database | Nested loop | Hash join | Merge join | Also |
|---|---|---|---|---|
| PostgreSQL | Yes | Yes | Yes | Parallel workers for big scans and joins; a genetic search when a query joins many tables |
| MySQL | Yes | Yes | No | Prefers index lookups in a nested loop when an index fits; uses hash joins otherwise |
| MariaDB | Yes | Yes, but off by default (`join_cache_level`) | No | Its optimizer has diverged from MySQL's since the fork |
| SQL Server | Yes | Yes | Yes | *Adaptive joins* (2017+) choose between hash and nested loop at run time |
| Oracle | Yes | Yes | Yes | *Adaptive plans* switch method during execution |
| SQLite | Yes, only | No; builds a temporary *automatic index* instead, which works almost like a hash join | No | Bloom filters to skip lookups that can't match |

**Plan caching and parameters.** Planning costs time, so engines reuse plans, and reuse brings a classic problem: a plan built for one parameter value can be bad for another (`WHERE status = 'pending'` matches 10 rows, `'done'` matches 10 million).

- **PostgreSQL** plans each statement on its own. A prepared statement runs with *custom* plans (built for the actual values) for its first five executions, then switches to a *generic* plan if that isn't estimated to be costlier. `plan_cache_mode` overrides the choice.
- **SQL Server** keeps compiled plans in a shared *plan cache*. It *sniffs* the parameter values at compile time, so the first caller's values shape the plan everyone else reuses: the classic "the procedure was fast yesterday" problem. `OPTION (RECOMPILE)` and the Parameter Sensitive Plan optimization in newer versions address it.
- **Oracle** shares cursors between sessions. It *peeks* at bind values on the first parse, then *adaptive cursor sharing* marks cursors whose best plan depends on the value and builds extra plans when needed.
- **MySQL and MariaDB** have no shared plan cache like these; statements are optimized when they run.

**Hints.** Oracle, SQL Server and MySQL let you override the planner with hints (MySQL's go in `/*+ ... */` comments). PostgreSQL has no built-in hints on purpose: you fix the statistics, the indexes or the query instead (the `pg_hint_plan` extension adds hints if you must).

### Problem 6: schema changes inside transactions

| Database | DDL inside a transaction |
|---|---|
| PostgreSQL, SQL Server, SQLite | Transactional: `CREATE`, `ALTER` and `DROP` roll back with everything else |
| MySQL, MariaDB | Each DDL statement commits the current transaction first; MySQL 8.4 adds many columns instantly (`ALGORITHM=INSTANT`) without rebuilding the table |
| Oracle | An implicit commit before and after every DDL statement |

In PostgreSQL, a deployment script that fails halfway leaves nothing behind. In MySQL and Oracle, the statements that already ran stay applied, so each step must be safe to rerun.

### Problem 7: durability, logs and replication

Every engine first writes changes to a sequential log, so a crash can be recovered by replaying it, and replication reuses that log.

| Database | Crash-recovery log | Replication built on it |
|---|---|---|
| PostgreSQL | Write-ahead log (WAL) | Streaming replication (ships WAL to standbys) and logical replication (publish and subscribe to table changes) |
| InnoDB | Redo log, plus a *doublewrite buffer* that protects against half-written pages | The binary log, a separate log of changes, feeds replicas |
| SQL Server | Transaction log | Always On availability groups |
| Oracle | Redo log | Data Guard standbys; RAC runs several servers on shared storage |
| SQLite | Rollback journal or WAL file | None built in |

### All seven problems side by side

| Problem | PostgreSQL | InnoDB (MySQL, MariaDB) | SQL Server | Oracle | SQLite |
|---|---|---|---|---|---|
| Table storage | Heap | Clustered on primary key | Clustered or heap | Heap (or index-organized) | Rowid B-tree |
| Old versions | In the table, removed by VACUUM | Undo log, purge | Version store, if enabled | Undo segments | None (WAL file in WAL mode) |
| Default isolation | Read committed | Repeatable read | Read committed (locking) | Read committed | Serializable |
| Readers block writers | No | No | Yes, unless RCSI | No | During writes |
| Join algorithms | Loop, hash, merge | Loop, hash | Loop, hash, merge, adaptive | Loop, hash, merge, adaptive | Loop (+ automatic index) |
| Plan reuse | Per prepared statement | None shared | Shared plan cache | Shared cursors | Per prepared statement |
| Transactional DDL | Yes | No | Yes | No | Yes |

### Choosing

1. **No strong reason otherwise:** PostgreSQL. It is free, strict about correctness, and its extensions cover maps, vectors and time series.
2. **Data lives with the app on one device, or in tests:** SQLite.
3. **Very high-volume, simple reads and writes by primary key, or a team with MySQL experience:** MySQL or MariaDB; the clustered primary key makes those lookups cheap.
4. **A Microsoft or Oracle shop with licences and DBAs in place:** SQL Server or Oracle.
5. **The company already runs one:** use it. The team's experience with its failure modes matters more than any feature table.

## In practice

All the output below is real, from PostgreSQL 18.6, MySQL 8.4.13 and SQLite 3.54 run locally.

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

SQLite: EXPLAIN QUERY PLAN, before the index exists
|--SCAN o
|--SEARCH c USING INTEGER PRIMARY KEY (rowid=?)
`--USE TEMP B-TREE FOR GROUP BY
```

PostgreSQL scans both tables in parallel and hash-joins them. MySQL loops over customers and looks up each one's orders through the index, and only falls back to a hash join when no index fits. SQLite has no hash join, so it scans orders and finds each customer through the rowid B-tree. Ask PostgreSQL for the result sorted by customer and it uses its third strategy, a merge join over two indexes:

```text
 Merge Join
   Merge Cond: (c.id = o.customer_id)
   ->  Index Only Scan using customers_pkey on customers c
   ->  Index Scan using orders_customer_id_idx on orders o
```

To read plans yourself, use `EXPLAIN ANALYZE` in PostgreSQL and MySQL, `EXPLAIN QUERY PLAN` in SQLite, the actual execution plan in SQL Server Management Studio, and `DBMS_XPLAN` in Oracle.

## Pitfalls

- **Testing on SQLite, running on PostgreSQL or MySQL.** Locking, isolation, types and planner behaviour all differ, so tests pass and production fails. Run integration tests against the same engine and major version as production.
- **Leaving transactions open.** An idle transaction blocks VACUUM in PostgreSQL and purge in InnoDB, and holds locks everywhere. Keep transactions short, and never wait on a user or an HTTP call inside one.
- **Assuming the same isolation behaviour after a move.** Code written for MySQL's repeatable read can see changing data on PostgreSQL's read committed, and the reverse. Set the isolation level you need explicitly.
- **Random UUIDs as InnoDB primary keys.** They scatter inserts across the clustered index. Use sequential IDs or UUIDv7.
- **Blaming the database for one bad plan.** Check statistics and parameter-sensitive plans first; the engine usually had the wrong estimate, not the wrong algorithm.

## Self-check

1. Your PostgreSQL table keeps growing although the row count is stable, and an analytics session has had a transaction open since yesterday. What's happening?
2. Why does a wide primary key make every index bigger in MySQL but not in PostgreSQL?
3. A transaction reads a row, another session commits a change to it, and the first transaction reads it again. What does it see on PostgreSQL and on MySQL with default settings, and why?
4. A nightly job updates 50,000 rows in SQL Server, and the whole app stalls while it runs. What's a likely cause, and a fix?
5. When would a planner choose a hash join over a nested loop, and why can't SQLite choose one?
6. A SQL Server procedure is fast for most customers but very slow for one big customer, depending on who called it first after a restart. What's going on?
7. A deployment script creates a table, then fails on the next statement. What state is the database in on PostgreSQL, and on MySQL?

<details>
<summary>Answers</summary>

1. Every update and delete leaves a dead row version in the table, and VACUUM can't remove versions that the open transaction might still need to see. The table and its indexes bloat until that transaction ends and vacuum catches up.
2. InnoDB secondary indexes store the primary key as the pointer to the row, so a wide key is copied into each index. PostgreSQL indexes store a small physical row location (`ctid`) instead.
3. PostgreSQL (read committed) sees the new value, because each statement takes a fresh snapshot. MySQL (repeatable read) sees the old value, because consistent reads reuse the snapshot from the transaction's first read.
4. Lock escalation: after about 5,000 row locks on one table, SQL Server takes a table lock, which blocks other sessions. In default read committed mode, readers also wait on the writer's locks. Update in smaller batches, and consider RCSI so readers use row versions.
5. For large inputs joined on equality with no useful index, building a hash table once beats one index lookup per row. SQLite only implements nested loops; it builds a temporary automatic index for the inner table instead, which serves the same purpose.
6. Parameter sniffing: the cached plan was compiled for the first caller's parameter values and reused for everyone. A plan suited to a small customer is wrong for a big one, or the reverse. Recompiling per call, or the Parameter Sensitive Plan optimization, addresses it.
7. PostgreSQL has transactional DDL, so if the script ran in one transaction, the rollback removes the new table too. MySQL committed when it ran `CREATE TABLE`, so the table stays and the script must be safe to rerun.

</details>

## Related

- [The N+1 problem](n-plus-one-problem.md): what the planner can't fix, because the application sends too many queries.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): what a transaction guarantees, independent of the engine, and how to write safely under concurrency.
- Database indexes and data replication (section 16, not written yet): B-trees, and copying data to other servers.
- NoSQL databases compared (section 17, not written yet): when a non-relational database fits better.

## References

- PostgreSQL: [Concurrency control: introduction](https://www.postgresql.org/docs/current/mvcc-intro.html), [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [Routine vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html), [Heap-only tuples](https://www.postgresql.org/docs/current/storage-hot.html), [Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html), [Planner/optimizer](https://www.postgresql.org/docs/current/planner-optimizer.html), [PREPARE (custom and generic plans)](https://www.postgresql.org/docs/current/sql-prepare.html), [How parallel query works](https://www.postgresql.org/docs/current/how-parallel-query-works.html), [How connections are established](https://www.postgresql.org/docs/current/connect-estab.html), [Logical replication](https://www.postgresql.org/docs/current/logical-replication.html).
- [Transactional DDL in PostgreSQL: a competitive analysis (PostgreSQL wiki)](https://wiki.postgresql.org/wiki/Transactional_DDL_in_PostgreSQL:_A_Competitive_Analysis): how other databases handle DDL in transactions.
- MySQL 8.4: [InnoDB multi-versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html), [Isolation levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html), [Clustered and secondary indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html), [Hash joins](https://dev.mysql.com/doc/refman/8.4/en/hash-joins.html), [Nested-loop joins](https://dev.mysql.com/doc/refman/8.4/en/nested-loop-joins.html), [Statements that cause an implicit commit](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html), [Online DDL operations](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html), [Doublewrite buffer](https://dev.mysql.com/doc/refman/8.4/en/innodb-doublewrite-buffer.html), [Optimizer hints](https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html), [Connection interfaces](https://dev.mysql.com/doc/refman/8.4/en/connection-interfaces.html).
- [MariaDB versus MySQL: compatibility](https://mariadb.com/docs/release-notes/community-server/about/compatibility-and-differences/mariadb-vs-mysql-compatibility): how far the fork has moved.
- SQL Server: [Transaction locking and row versioning guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide), [Clustered and nonclustered indexes](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/clustered-and-nonclustered-indexes-described), [Joins](https://learn.microsoft.com/en-us/sql/relational-databases/performance/joins), [Query processing architecture (plan cache, parameter sensitivity)](https://learn.microsoft.com/en-us/sql/relational-databases/query-processing-architecture-guide), [Accelerated database recovery](https://learn.microsoft.com/en-us/sql/relational-databases/accelerated-database-recovery-concepts).
- Oracle Database 23: [Data concurrency and consistency](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/data-concurrency-and-consistency.html), [Transactions](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/transactions.html), [Indexes and index-organized tables](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/indexes-and-index-organized-tables.html), [Joins](https://docs.oracle.com/en/database/oracle/oracle-database/23/tgsql/joins.html), [Cursor sharing and adaptive cursor sharing](https://docs.oracle.com/en/database/oracle/oracle-database/23/tgsql/improving-rwp-cursor-sharing.html), [Process architecture](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/process-architecture.html).
- SQLite: [Isolation](https://www.sqlite.org/isolation.html), [Write-ahead logging](https://www.sqlite.org/wal.html), [File locking](https://www.sqlite.org/lockingv3.html), [Transactions](https://www.sqlite.org/lang_transaction.html), [Query optimizer overview](https://www.sqlite.org/optoverview.html), [Rowid tables](https://www.sqlite.org/rowidtable.html), [Appropriate uses for SQLite](https://www.sqlite.org/whentouse.html).
