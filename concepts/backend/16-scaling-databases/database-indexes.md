---
title: Database indexes
track: backend
section: 16-scaling-databases
group: Scaling Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Database indexes

> **TL;DR:** A database index is a separate, ordered data structure (usually a B-tree) that lets the database find matching rows in a few page reads instead of scanning the entire table. Every index trades write speed, disk space and memory for faster reads and sorts, because every `INSERT`, `UPDATE` and `DELETE` has to maintain it. Getting indexes right means choosing the right composite column order (equality before range), knowing when covering or partial indexes pay off, and verifying with `EXPLAIN ANALYZE` that the planner actually uses the index.

## Why it matters

An endpoint that runs in 4 ms on a 5,000-row staging database can take 3 seconds on 5 million production rows because the database reads every page in the table to find ten rows. Adding the right index often drops that query back to a few milliseconds without changing application code or adding servers.

Indexes are also the easiest performance feature to overuse. Every extra index slows down writes, takes up buffer-pool memory, increases crash-recovery log volume and makes background cleanup work harder. Knowing how indexes work underneath lets you design them for your real queries, spot why the planner ignored an index, and add or remove indexes safely on live traffic.

## How it works

### B-trees: why lookups stay fast as tables grow

Without an index, finding `WHERE email = 'linh@example.com'` requires a *full table scan* (called a `Seq Scan` in PostgreSQL, `ALL` in MySQL): reading every page of the table, `O(N)`.

The default index in PostgreSQL, MySQL and Oracle is a **B-tree** (more precisely, a *B+tree*): a balanced tree made of fixed-size disk pages (8 KB in PostgreSQL and typically in Oracle, 16 KB in MySQL's InnoDB engine).

1. **Root and branch pages** hold sorted divider keys and pointers to child pages.
2. **Leaf pages** hold the indexed key values in sorted order, together with pointers to the table rows. Each leaf page also links to its previous and next leaf page.
3. **High fan-out keeps the tree shallow.** One 8 KB or 16 KB page holds hundreds of keys. A B-tree over 100 million rows is usually only 3 to 4 levels deep, so a lookup reads 3 to 4 pages (`O(log N)`) instead of millions, and the root and upper branch pages almost always sit in RAM.
4. **Sorted, linked leaves serve more than equality.** Once the engine descends to the first matching leaf entry, it can walk sideways along the leaf chain to answer range queries (`<`, `<=`, `>`, `>=`, `BETWEEN`), prefix matches (`LIKE 'abc%'`), `MIN`/`MAX` and `ORDER BY` without an extra sort step.

### Clustered vs secondary indexes

What the leaf page points to depends on how the database stores the table itself (covered in detail in [Relational databases compared](../01-relational-databases/relational-databases-compared.md)):

| Database | Table storage | What a secondary index leaf stores | Lookup cost (non-covering) |
|---|---|---|---|
| PostgreSQL | Heap (rows live wherever space fits) | The row's physical location (`ctid`: page and slot) | Walk the index, then fetch the heap page |
| MySQL (InnoDB) | Clustered B-tree sorted by the primary key | The primary key value | Walk the secondary index, then walk the primary-key B-tree (two tree lookups) |
| Oracle | Heap by default; index-organized table (IOT) is optional | The row's physical address (`ROWID`) | Walk the index, then fetch the table block |

Two direct consequences for index design:

- **Primary key shape matters most in InnoDB.** Because every InnoDB secondary index embeds the primary key, a wide primary key (such as a 36-byte string UUID) inflates every secondary index on the table. Random primary keys (UUIDv4) also insert rows into random leaf pages of the clustered table, causing frequent *page splits* and poor cache locality; sequential keys (`bigint` identity or time-ordered UUIDv7) append cleanly to the right edge.
- **Secondary lookups do random I/O.** Matching 500 rows spread across 500 heap pages means 500 random page fetches. When too many rows match, the planner switches to a *Bitmap Heap Scan* (in PostgreSQL, collecting matching page numbers first and reading them in physical page order) or skips the index and reads the table sequentially.

### Composite (multi-column) indexes and column order

A single-column index only helps with one column at a time. When queries filter on several columns together — `WHERE tenant_id = 42 AND status = 'open' ORDER BY created_at DESC` — a **composite index** on `(tenant_id, status, created_at)` keeps entries sorted first by `tenant_id`, then within the same tenant by `status`, then within the same status by `created_at`.

**The leftmost prefix rule.** A B-tree on `(a, b, c)` can directly serve queries filtering on `(a)`, `(a, b)`, or `(a, b, c)`. It cannot jump straight to `WHERE b = 10` alone, because values of `b` are scattered under every value of `a`. (Some engines can try a *skip scan* when the leading column has very few distinct values, such as a boolean, but you shouldn't count on it for high-cardinality leading columns.)

**How to order columns (Equality → Sort / Range):**

1. **Equality columns (`=`) first.** Every equality predicate pins a prefix to one value, keeping the remaining columns cleanly sorted. If several columns use equality, put the one that other queries filter on *by itself* first; otherwise, column order among equality predicates matters little for lookup speed (though putting the more selective or more frequently shared column first often lets you drop a separate single-column index).
2. **Range (`>`, `<`, `BETWEEN`) or `ORDER BY` next.** Once a query uses a range predicate on a column, the rows returned can have different values for that column, so columns *after* it in the index are no longer globally sorted and cannot narrow the scan cleanly.
   - For `WHERE tenant_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT 20`, put `(tenant_id, status, created_at)`: equality pins both `tenant_id` and `status`, and the engine reads the last 20 entries in leaf order with zero sorting.
   - For `WHERE tenant_id = ? AND total_cents > 5000 ORDER BY created_at DESC`, you have to choose: `(tenant_id, total_cents)` narrows the scan and then sorts the survivors, while `(tenant_id, created_at)` walks rows in `created_at` order and stops once it finds 20 rows matching `total_cents > 5000`. Which wins depends on how selective `total_cents > 5000` is; check with `EXPLAIN ANALYZE`.

Because a composite index already serves its leading columns, an index on `(tenant_id, created_at)` makes a separate index on `(tenant_id)` redundant.

### Covering indexes and index-only scans

If every column a query reads (`WHERE`, `JOIN`, `ORDER BY` and `SELECT`) is present in the index, the engine can answer the query from the index pages alone without touching the table. PostgreSQL calls this an **Index Only Scan**; MySQL shows **`Using index`** in `EXPLAIN`'s `Extra` column.

- **Key columns vs `INCLUDE` columns.** In PostgreSQL, `CREATE INDEX ON orders (tenant_id, created_at) INCLUDE (total_cents)` puts `total_cents` only in the leaf pages as payload. It keeps branch pages smaller (higher fan-out) and lets a `UNIQUE` index enforce uniqueness on the key columns while still covering extra columns. In MySQL (InnoDB), every secondary index already includes the primary key automatically, and additional covering columns are appended to the composite key.
- **PostgreSQL's visibility map caveat.** PostgreSQL index entries do not store MVCC visibility metadata (`xmin`/`xmax`). To skip reading the heap during an Index Only Scan, PostgreSQL checks the table's *visibility map*, which tracks whether every row on a heap page is visible to all transactions. Writes clear a page's all-visible bit, and `VACUUM` sets it again. On a heavily updated table where autovacuum falls behind, an Index Only Scan still has to visit the heap to check row visibility — showing up as high `Heap Fetches` in `EXPLAIN ANALYZE`.

### Index types beyond B-tree

B-trees cover most backend queries, but other structures exist for workloads B-trees handle poorly:

| Index type | Engines | Best for | Trade-off |
|---|---|---|---|
| **B-tree** | PostgreSQL, MySQL, Oracle | Equality, ranges, sorting, prefix `LIKE 'foo%'`, unique constraints | Default choice; larger than BRIN on huge append-only tables, can't index inside JSON/arrays |
| **Hash** | PostgreSQL (`USING hash`); InnoDB uses an automatic internal adaptive hash in memory | Equality (`=`) only, especially on wide values | No ranges, no `ORDER BY`, no multi-column prefix lookups; rarely beats B-tree in practice |
| **GIN** (Generalized Inverted Index) | PostgreSQL | Multi-value columns: `jsonb` containment (`@>`), arrays, full-text `tsvector` | Much slower writes than B-tree (buffers updates in a pending list); no index-only scans |
| **GiST** (Generalized Search Tree) | PostgreSQL | Geospatial data (PostGIS), overlapping date/number ranges (`&&`), nearest-neighbour search | Lossy for some types (must recheck heap rows) |
| **BRIN** (Block Range Index) | PostgreSQL | Huge append-only tables where physical row order matches the column (e.g., `created_at` on billions of log rows) | Stores only min/max per block range (kilobytes instead of gigabytes), but useless if rows are updated or out of physical order |
| **Partial index** | PostgreSQL (`WHERE ...`); emulated in MySQL (generated column) and Oracle (function-based index) | Indexing only the small hot slice of a table (e.g. `WHERE status = 'pending'` or `WHERE deleted_at IS NULL`) | Tiny and skips write overhead on non-matching rows; queries must include a matching `WHERE` predicate so the planner knows it can use it |
| **Expression / function-based index** | PostgreSQL, MySQL 8.4, Oracle | Queries that filter on a computed value such as `lower(email)` | The query must write the exact same expression; adds CPU cost on writes |
| **Bitmap index** | Oracle | Low-cardinality columns (`country`, `tier`) combined with `AND`/`OR` in read-heavy data warehouses | Poor under concurrent OLTP writes because updating one bitmap segment locks many rows. *(Not to be confused with PostgreSQL's Bitmap Index Scan, which builds a temporary in-memory bitmap at query time from regular indexes.)* |

### The write cost of indexes

Every index is a second copy of those columns that must stay in sync with the table on every write:

1. **`INSERT` updates every index.** A table with 8 indexes performs 1 table write plus 8 index writes per inserted row. Inserting keys in the middle of a leaf page can also split the page into two half-full pages, causing extra disk writes and wasted space (*fragmentation*).
2. **`DELETE` updates every index.** Entries must be removed or marked dead in every index (and cleaned up later by `VACUUM` or InnoDB purge).
3. **`UPDATE` hurts more than people expect.** Updating an indexed column modifies that index. Worse, in PostgreSQL, modifying *any* indexed column disables **HOT (Heap-Only Tuple)** updates — forcing PostgreSQL to insert new entries into *every* index on the table, even indexes on columns that did not change.
4. **Memory, logs and maintenance.** Every index update writes redo/WAL records, competes for `shared_buffers` or the InnoDB buffer pool (pushing hot data pages out of RAM), and gives `VACUUM` and `ANALYZE` more pages to scan.

### Why the planner ignores an index

Adding an index does not force the database to use it. The cost-based optimizer skips an index when a scan is cheaper or when the query makes the index unusable:

- **Low selectivity.** *Selectivity* is the fraction of rows a condition matches (low fraction = high selectivity). A filter on a unique `email` matches 0.0001% of rows (great for an index). A filter `WHERE is_active = true` matching 85% of rows would trigger random reads across almost every page of the table, so a sequential scan is far faster. As a rough rule of thumb, once a query reads more than ~10–20% of a table (unless it's an index-only scan), a sequential scan usually wins.
- **Tiny tables.** On a table of 50 rows that fits in one page, reading that single page beats traversing a tree.
- **Non-sargable predicates** (*Search ARGument ABLE* — expressions the planner can turn into index key bounds):
  - Wrapping the column in a function: `WHERE lower(email) = ?`, `WHERE extract(year FROM created_at) = 2026`, or `WHERE price * 1.1 > 100`. The B-tree stores raw values, not transformed ones.
  - Leading wildcards: `LIKE '%@gmail.com'`. Keys are sorted from the first character, so the engine cannot seek to a starting point. (Prefix `LIKE 'linh%'` can use a B-tree, though PostgreSQL needs `text_pattern_ops` when the database collation is not `C`.)
  - Implicit type mismatches: comparing a `varchar` column to an integer (`WHERE external_id = 98765`) casts the column on every row.
- **`OR` across separate columns** or negative conditions (`!=`, `NOT IN`): often harder to satisfy with one range scan, though the planner can sometimes combine two indexes with a BitmapOr.
- **Stale statistics.** The planner relies on table histograms and row counts refreshed by `ANALYZE` (PostgreSQL), `ANALYZE TABLE` (MySQL) or Oracle's statistics jobs. After a bulk load or huge delete, outdated stats can convince the planner that a table has 100 rows when it has 5 million.

### Reading query plans (`EXPLAIN`)

Always verify an index with the query plan instead of guessing:

- **PostgreSQL:** `EXPLAIN (ANALYZE, BUFFERS) SELECT ...` executes the query and prints both *estimated* and *actual* rows, time, scan method, and memory/disk page reads (`Buffers: shared hit=... read=...`). Wrap writes in `BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;` so you don't commit test changes.
- **MySQL:** `EXPLAIN SELECT ...` shows `type` (best to worst: `const` → `eq_ref` → `ref` → `range` → `index` → `ALL`), `possible_keys`, `key` (the index actually picked), `key_len` (bytes used — tells you how many columns of a composite index matched), `rows` and `Extra` (`Using index` for covering, `Using filesort` for an extra sort). `EXPLAIN ANALYZE` runs the query and prints actual row counts and timings.
- **Oracle:** `EXPLAIN PLAN FOR ...` followed by `SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);`, or `DBMS_XPLAN.DISPLAY_CURSOR` for actual runtime stats.

Four things to look at first in any plan:

1. **Estimated vs actual rows.** A 100× mismatch means stale statistics or correlated columns; bad estimates cascade into bad join choices (like a nested loop over 200,000 rows).
2. **Scan type.** Look for unexpected `Seq Scan` (`ALL` in MySQL) on large tables, or `Index Scan` where you expected `Index Only Scan` (`Using index`).
3. **`Rows Removed by Filter` (PostgreSQL) or low `filtered` % (MySQL).** The index matched 50,000 rows and the table filter threw away 49,980 of them — a sign that a composite index or better leading column is missing.
4. **Extra sorts and heap fetches.** `Sort` spilling to disk (`External Merge`) usually means the index doesn't match the `ORDER BY`; high `Heap Fetches` on a PostgreSQL `Index Only Scan` points at vacuum lag.

## In practice

### Designing a composite and partial index for a hot endpoint

Consider an `orders` table with 20 million rows where a dashboard endpoint lists the 20 newest pending orders for one tenant:

```sql
SELECT id, created_at, total_cents
FROM orders
WHERE tenant_id = 42 AND status = 'pending'
ORDER BY created_at DESC
LIMIT 20;
```

With only a single-column index on `(tenant_id)`, PostgreSQL reads every order tenant 42 ever placed, filters out completed ones, and sorts the rest:

```text
-- Illustrative EXPLAIN (ANALYZE, BUFFERS) before:
Limit  (actual time=184.2..184.3 rows=20 loops=1)
  ->  Sort  (actual time=184.2..184.2 rows=20 loops=1)
        Sort Key: created_at DESC
        Sort Method: top-N heapsort  Memory: 26kB
        ->  Index Scan using idx_orders_tenant on orders  (actual rows=1420 loops=1)
              Index Cond: (tenant_id = 42)
              Filter: (status = 'pending')
              Rows Removed by Filter: 98580
              Buffers: shared hit=12410 read=4820
```

Now look at the two options:

```sql
-- Option A: composite covering index (helps any status value)
CREATE INDEX CONCURRENTLY idx_orders_tenant_status_created
  ON orders (tenant_id, status, created_at DESC)
  INCLUDE (id, total_cents);

-- Option B: partial covering index (if only ~2% of rows are 'pending' and
-- other statuses don't need this index — much smaller, zero write cost on completed rows)
CREATE INDEX CONCURRENTLY idx_orders_pending_tenant_created
  ON orders (tenant_id, created_at DESC)
  INCLUDE (id, total_cents)
  WHERE status = 'pending';
```

With either index, the planner jumps straight to the matching leaf slice, reads 20 entries in reverse order with no sort and (once pages are all-visible) zero heap fetches:

```text
-- Illustrative EXPLAIN (ANALYZE, BUFFERS) after:
Limit  (actual time=0.06..0.08 rows=20 loops=1)
  ->  Index Only Scan using idx_orders_pending_tenant_created on orders
        Index Cond: (tenant_id = 42)
        Heap Fetches: 0
        Buffers: shared hit=4
```

### Rewriting non-sargable queries

Before adding a new index, check whether the query itself is blocking an existing one:

```sql
-- Bad: wraps created_at in a function, so an index on (created_at) is skipped
SELECT * FROM orders WHERE date_trunc('day', created_at) = '2026-12-08';

-- Good: half-open range lets a plain B-tree index on (created_at) seek directly
SELECT * FROM orders
WHERE created_at >= '2026-12-08 00:00:00+00'
  AND created_at <  '2026-12-09 00:00:00+00';
```

When you genuinely need case-insensitive lookup on `email`, create an expression index that matches the query's exact expression:

```sql
-- PostgreSQL (and similar syntax in Oracle; MySQL 8.4 wraps the expression in extra parentheses)
CREATE UNIQUE INDEX CONCURRENTLY idx_users_lower_email ON users (lower(email));

SELECT id, name FROM users WHERE lower(email) = lower($1);
```

### Adding indexes in production without blocking writes

Building a regular index on a large live table can take minutes and stall every request writing to that table:

- **PostgreSQL:** always use `CREATE INDEX CONCURRENTLY`. It makes two passes over the table without taking a lock that blocks `INSERT`, `UPDATE` or `DELETE`. Two operational catches: it **cannot run inside a transaction block** (`BEGIN ... COMMIT`, so your migration tool must disable transactions for that step), and if it fails partway (for example on a duplicate key in a unique index), it leaves an `INVALID` index behind that still slows writes and must be removed with `DROP INDEX CONCURRENTLY`.
- **MySQL (InnoDB):** use `ALTER TABLE orders ADD INDEX idx_name (...), ALGORITHM=INPLACE, LOCK=NONE;`. Concurrent reads and writes keep flowing while InnoDB builds the index in place, though it still takes a brief metadata lock at the start and end — an idle long-running transaction can queue traffic behind that metadata lock.
- **Oracle:** use `CREATE INDEX idx_name ON orders (...) ONLINE;`.

### Auditing unused and redundant indexes

Every few months on a growing backend, look for indexes that cost writes without serving reads. In PostgreSQL:

```sql
SELECT schemaname, relname AS table_name, indexrelname AS index_name,
       idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC;
```

Before dropping any row with `idx_scan = 0`: confirm stats weren't reset recently, wait at least a full business cycle (monthly billing or reporting jobs run rarely), check `pg_stat_user_indexes` on **read replicas** too, and never drop an index that backs a `PRIMARY KEY` or `UNIQUE` constraint.

## Pitfalls

- **Indexing every column "just in case."** Unused indexes slow every `INSERT` and `DELETE`, disable PostgreSQL HOT updates when touched, bloat backups and push hot data out of RAM. Add indexes for real queries backed by `EXPLAIN ANALYZE`.
- **Forgetting indexes on foreign keys.** MySQL's InnoDB creates an index on foreign-key columns automatically, but PostgreSQL and Oracle do **not**. Without one, joining parent to child or deleting a parent row scans the entire child table.
- **Putting a range column before an equality column.** An index on `(created_at, tenant_id)` forces the engine to scan every tenant's rows inside the date window instead of jumping straight to one tenant's slice.
- **Keeping redundant prefix indexes.** Once `(tenant_id, created_at)` exists, a separate index on `(tenant_id)` adds pure write overhead unless it enforces a constraint the composite index cannot.
- **Running `CREATE INDEX` without `CONCURRENTLY` in PostgreSQL.** Plain `CREATE INDEX` takes a `SHARE` lock that blocks all writes until the build completes, turning a routine migration on a busy table into an outage.
- **Assuming `Index Scan` is always better than `Seq Scan`.** On small tables or low-selectivity filters matching a large chunk of rows, sequential reads beat random index lookups. Don't fight the planner before checking statistics and selectivity.
- **Overlooking index-based locking in InnoDB.** Under MySQL's InnoDB engine, `UPDATE ... WHERE col = ?` or `SELECT ... FOR UPDATE` locks rows through the index it scans. If no index matches, InnoDB scans and locks *every* row in the clustered index, blocking unrelated writes across the whole table.
- **Dropping an index that looks unused on the primary.** Read replicas have their own query traffic and stats, and unique indexes enforce correctness even when `idx_scan` is zero.

## Self-check

1. Walk through how a B-tree finds one row in a 100-million-row table in ~4 page reads, and explain why the same structure also speeds up range queries and `ORDER BY`.
2. A slow endpoint runs `WHERE customer_id = ? AND status = 'paid' AND created_at >= ? ORDER BY created_at DESC LIMIT 20`. What composite index would you create, in what column order, and why? What should you do if an index on `(customer_id)` already exists?
3. Your `orders` table has an index on `(status)`. Queries for `status = 'pending'` (1% of rows) use the index, while queries for `status = 'completed'` (95% of rows) do a sequential scan. Why, and how could you shrink the index if you only ever query pending orders?
4. In PostgreSQL, `EXPLAIN (ANALYZE, BUFFERS)` shows an `Index Only Scan` on a write-heavy table, yet it reports 40,000 `Heap Fetches` and takes 300 ms. What is happening, and how do you fix it?
5. Why does adding five extra indexes slow down writes — including a PostgreSQL-specific penalty when an `UPDATE` modifies an indexed column?
6. Give three mistakes in a `WHERE` clause that silently stop the planner from using an existing B-tree index, and how to fix each.
7. How do you add an index to a 50-million-row live table in PostgreSQL without blocking writes? Name two operational gotchas of that command.
8. Compare what happens during a non-covering secondary index lookup in PostgreSQL vs MySQL (InnoDB). Why does a wide or random UUIDv4 primary key hurt InnoDB indexes more than PostgreSQL indexes?
9. `EXPLAIN ANALYZE` shows the planner estimated `rows=15` but actually read `rows=180,000`, picking a slow nested loop. What is the first thing to check?
10. When would you pick a GIN index or a BRIN index in PostgreSQL over a B-tree?

<details>
<summary>Answers</summary>

1. Each 8 KB–16 KB B-tree page holds hundreds of sorted keys, so even 100 million entries fit in a balanced tree 3 to 4 levels deep: one read at the root, one or two branch reads, and one leaf read (`O(log N)`), with upper levels usually cached in RAM. Because leaf pages store entries in sorted order and link to their neighbours, the engine can seek to the start of a range and walk sideways in order, answering `<`/`>`/`BETWEEN` and `ORDER BY` without an extra sort.
2. Create `(customer_id, status, created_at)` (or `(customer_id, status, created_at DESC)`): equality columns first (`customer_id`, `status`) pin the tree to one narrow sorted slice, and `created_at` comes last so the engine handles both the `>=` range and `ORDER BY created_at DESC LIMIT 20` by walking the leaf chain backward. Drop the existing `(customer_id)` index once the composite index is in place, because the leftmost prefix covers single-column `customer_id` lookups.
3. Selectivity: fetching 95% of the table through an index means reading the index plus random I/O across nearly every table page, which is much slower than a single sequential scan. If you only query pending rows, replace it with a **partial index** (`CREATE INDEX ... ON orders (created_at) WHERE status = 'pending'` in PostgreSQL): it stores only the 1% slice, stays tiny in RAM, and incurs zero index write cost when rows are completed.
4. PostgreSQL indexes don't store MVCC visibility info, so an Index Only Scan checks the visibility map to confirm a heap page is "all-visible." Heavy writes clear the all-visible bits, forcing PostgreSQL to fetch heap rows to verify visibility until `VACUUM` marks the pages all-visible again. Fix it by tuning autovacuum to run more aggressively on that table (for example lowering `autovacuum_vacuum_scale_factor`).
5. Every `INSERT` and `DELETE` must update every index tree (causing extra page I/O, page splits, WAL/redo volume and buffer-pool pressure). On `UPDATE`, changing an indexed column updates that index — and in PostgreSQL, modifying *any* indexed column prevents a **HOT (Heap-Only Tuple)** update, forcing PostgreSQL to insert new pointers into *all* indexes on the table, even those whose columns didn't change.
6. (1) Wrapping the column in a function, like `WHERE lower(email) = ?` or `WHERE extract(year FROM created_at) = 2026` → rewrite as a range (`>=` and `<`) or create an expression index on `lower(email)`. (2) Leading wildcard `LIKE '%foo'` → use prefix search `LIKE 'foo%'`, trigram/GIN indexing, or a dedicated search engine. (3) Type mismatch, like comparing a `varchar` column to an integer → pass a parameter of the matching column type so the database doesn't cast the column on every row.
7. Run `CREATE INDEX CONCURRENTLY ...`. Two gotchas: (1) it cannot execute inside a transaction block (`BEGIN ... COMMIT`), so migrations must run it outside a transaction; (2) it takes longer (two scans) and if it fails (e.g., unique violation), it leaves an `INVALID` index that still slows writes and must be manually dropped with `DROP INDEX CONCURRENTLY`.
8. PostgreSQL's secondary index leaf stores the row's physical location (`ctid`), so it reads the index then fetches the heap page directly. InnoDB's secondary index leaf stores the **primary key**, so it walks the secondary index and then walks the clustered primary-key B-tree (two tree traversals). Because InnoDB copies the primary key into every secondary index, a wide primary key bloats every index; and random UUIDv4 keys insert into random clustered leaf pages, causing page splits and poor cache locality.
9. Stale table statistics (run `ANALYZE` / `ANALYZE TABLE`), or strongly correlated columns where independent single-column stats mislead the planner (in PostgreSQL, `CREATE STATISTICS` adds multi-column statistics). Fixing the row estimate lets the planner choose a hash join or better index on its own.
10. **GIN** when indexing multi-value columns where queries test membership or containment inside a value — `jsonb` (`@>`), arrays, or full-text search (`tsvector`). **BRIN** on huge, append-only tables (such as time-series logs) where physical row order strongly correlates with a column like `created_at` and you want an index that takes kilobytes instead of gigabytes.

</details>

## Related

- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): how PostgreSQL, MySQL and Oracle store tables (heap vs clustered), run HOT updates, lock index ranges and choose join algorithms.
- [The N+1 problem](../01-relational-databases/n-plus-one-problem.md): why fast indexed queries still stall an endpoint when application code fires one per row.
- [Caching basics](../04-caching/caching-basics.md): why you fix missing indexes and slow queries before putting a cache in front of the database.
- [Database design patterns: SQL and NoSQL](../17-nosql-databases/database-design-patterns.md): indexing foreign keys, soft deletes with partial indexes, `jsonb` GIN indexes, keyset pagination and secondary indexes in NoSQL stores.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): spotting missing indexes in production as long SQL spans in distributed traces.
- Profiling database performance (section 09, not written yet): finding slow queries across a workload with slow query logs and `pg_stat_statements`.
- [Data replication](data-replication.md): scaling read traffic and adding failover once indexing on one server isn't enough.
- Sharding (this section, not written yet): splitting writes and storage horizontally across servers once one primary hits its limit.
- Search engines: Elasticsearch and Solr (section 14, not written yet): inverted indexes built specifically for full-text search at scale.
- [Unique ID generator](../../system-design/02-building-blocks/unique-id-generator.md): choosing primary keys that insert well at scale.
- [APIs, caching and scaling traps](../19-interview-questions/apis-caching-and-scaling-traps.md): senior interview traps on composite leftmost prefixes and index write amplification.

## References

- PostgreSQL: [Index types](https://www.postgresql.org/docs/current/indexes-types.html), [Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html), [Index-only scans and covering indexes](https://www.postgresql.org/docs/current/indexes-index-only-scans.html), [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html), [Indexes on expressions](https://www.postgresql.org/docs/current/indexes-expressional.html), [CREATE INDEX (`CONCURRENTLY`)](https://www.postgresql.org/docs/current/sql-createindex.html), [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html), [Heap-only tuples (HOT)](https://www.postgresql.org/docs/current/storage-hot.html).
- MySQL 8.4: [Optimization and indexes](https://dev.mysql.com/doc/refman/8.4/en/optimization-indexes.html), [Multiple-column indexes](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html), [Clustered and secondary indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html), [Comparison of B-tree and hash indexes](https://dev.mysql.com/doc/refman/8.4/en/index-btree-hash.html), [EXPLAIN output format](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html), [Online DDL operations](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html).
- Oracle Database 23: [Indexes and index-organized tables](https://docs.oracle.com/en/database/oracle/oracle-database/23/cncpt/indexes-and-index-organized-tables.html).
