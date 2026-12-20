---
title: Data replication
track: backend
section: 16-scaling-databases
group: Scaling Databases
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Data replication

> **TL;DR:** Data replication keeps copies of the same database on multiple servers so you can scale read traffic, survive server or zone failures without waiting for a backup restore, and serve distant users with lower latency. In the standard primary-replica setup, one primary takes all writes and streams its change log to read replicas; this scales reads and adds failover, but does not scale write throughput. Asynchronous replication keeps writes fast at the cost of replication lag and possible data loss on failover, while synchronous replication prevents data loss at the cost of write latency and availability — and because async replicas lag behind, applications must deliberately protect read-after-write consistency.

## Why it matters

Once queries are properly indexed, a single database server usually hits one of two limits first: read queries (dashboards, feeds, search, reporting) saturate its CPU and memory, or a single hardware failure would take the whole service offline while you restore a backup.

Replication addresses three separate needs:

1. **Read scaling.** Move read-only `SELECT` queries — and especially heavy analytics or reporting queries — onto read replicas so the primary stays responsive for writes.
2. **High availability and disaster recovery.** Keep an up-to-date standby in another availability zone or region so you can promote it in seconds if the primary fails, rather than spending hours restoring from backups.
3. **Lower read latency across regions.** Put read replicas closer to users in distant regions so local reads don't cross an ocean (writes still travel to the primary).

Two things single-primary replication does **not** give you:

- **It does not scale writes.** Every replica still has to apply every write the primary accepts, so write throughput remains capped by the single primary (when writes outgrow one server, you need sharding).
- **It is not a backup.** An accidental `DELETE` without a `WHERE` clause or a `DROP TABLE` replicates to every copy in milliseconds. You still need regular backups and point-in-time recovery (PITR).

## How it works

### Primary-replica (single-leader) replication

Most relational backends use **primary-replica** (single-leader) replication. One server — the **primary** — accepts all writes (`INSERT`, `UPDATE`, `DELETE` and schema changes). One or more **replicas** (standbys) continuously receive those changes and serve read-only queries.

A write moves through four steps:

1. The application sends a write transaction to the primary.
2. The primary appends the change to its sequential log — the write-ahead log (WAL) in PostgreSQL, the binary log in MySQL, or the redo log in Oracle — and commits.
3. The primary streams those log records over the network to each connected replica (or ships archived log segments).
4. Each replica writes the incoming log records locally and **replays** (applies) them against its own data files, making the change visible to readers on that replica.

### Physical vs logical replication

Engines ship changes at two different levels of abstraction:

| Approach | What is shipped | Strengths | Trade-offs |
|---|---|---|---|
| **Physical (log-shipping / WAL streaming)** | Byte-level page and storage log records | Exact binary copy of the entire cluster; fast; replicates DDL and indexes automatically | Same engine and major version; replicates the whole cluster, not selected tables; replicas are strictly read-only |
| **Logical (row-based / pub-sub)** | Row-level change events (`INSERT`, `UPDATE`, `DELETE` with column values) | Replicate selected tables; stream across major engine versions for near-zero-downtime upgrades; feed downstream consumers (change data capture) | Higher overhead; schema changes (DDL) often aren't replicated automatically; tables need a primary key or replica identity |

How the three main relational engines implement replication:

| Engine | Primary mechanism | Notes |
|---|---|---|
| **PostgreSQL** | **Streaming replication** (physical WAL shipping) to hot standbys; **Logical replication** (publication/subscription) | Physical hot standbys serve read-only queries (`hot_standby = on`). Logical replication uses logical decoding slots to publish chosen tables. |
| **MySQL 8.4** | **Binary log replication** (`binlog_format = ROW` by default) with **GTIDs** (Global Transaction Identifiers) | `ROW` logs exact row changes. Older **statement-based** (`STATEMENT`) logging re-runs the SQL text on the replica, which breaks on non-deterministic queries like `NOW()`, `UUID()`, or `UPDATE ... LIMIT 10` without `ORDER BY`. GTIDs (`source_uuid:seq`) replace brittle file/byte offsets during failover. |
| **Oracle** | **Oracle Data Guard** (redo transport to physical or logical standbys) | Physical standbys (Active Data Guard when open for reads) apply redo blocks directly; logical standbys convert redo back into SQL statements. |

### Synchronous vs asynchronous vs semi-synchronous replication

The biggest operational choice in replication is **when the primary tells the client `COMMIT` succeeded** relative to the replicas:

| Mode | When `COMMIT` returns to the client | Write latency | Data loss if primary dies (RPO) | What happens if a replica goes down |
|---|---|---|---|---|
| **Asynchronous** (default) | Right after the primary flushes its own log; replicas catch up in the background | Lowest (local disk only) | **Possible** — committed transactions not yet shipped to a replica are lost | Primary keeps taking writes normally |
| **Synchronous** | After the primary *and* the designated standby(s) confirm the log is safely stored (or applied) | Higher — every commit pays at least one network round trip plus standby disk flush | **Zero** (as long as the sync standby survives) | **Writes stall** if no sync standby is reachable (Oracle *Maximum Protection* shuts down the primary) |
| **Semi-synchronous** (hybrid) | After **at least one** standby (or a quorum of standbys) confirms receipt; remaining standbys stay async | Moderate (one network round trip to the fastest sync standby) | **Zero** under normal operation | If you have two standbys and wait for any one (`ANY 1`), losing one standby has no impact; if *all* standbys fail, engines either block or fall back to async |

Two subtle details interviewers love to probe:

- **Flush vs apply in PostgreSQL (`synchronous_commit`).** Setting `synchronous_commit = 'on'` (with `synchronous_standby_names` configured) waits for the standby to **flush** the WAL to its disk — guaranteeing zero data loss on primary failure, **not** immediate read visibility on that standby. The standby still has to replay those WAL records before a `SELECT` sees them. If you need a read on that standby immediately after `COMMIT` to see the write, you must use `synchronous_commit = 'remote_apply'` — which waits for flush *and* replay, adding extra latency.
- **Availability fallback modes.** Waiting on a single synchronous standby makes that standby a single point of failure for writes. Production setups avoid that in two ways:
  - **PostgreSQL quorum sync:** `synchronous_standby_names = 'ANY 1 (standby_a, standby_b)'` commits as soon as *either* standby acknowledges, so one slow or dead standby doesn't stall writes.
  - **Fallback to async:** MySQL's semisynchronous replication waits for one replica to write events to its relay log, and falls back to async after a configurable timeout (`rpl_semi_sync_source_timeout`). Oracle Data Guard's **Maximum Availability** mode runs synchronously while a standby is reachable and automatically degrades to asynchronous **Maximum Performance** mode if all standbys disconnect, resuming zero-data-loss protection once a standby catches up.

### Replication lag and the anomalies it causes

Under asynchronous replication, every replica trails the primary by **replication lag** — normally a few milliseconds, but easily seconds or minutes during heavy write bursts (backfills, large migrations, bulk deletes), network congestion, under-provisioned replica hardware, or long-running read queries blocking WAL replay.

Even a 50-millisecond lag causes user-visible bugs:

1. **Read-after-write violation (stale own write).** A user edits their profile or places an order (`POST /orders` hits the primary). The browser immediately redirects to `GET /orders/123`, which routes to a lagging read replica and returns `404 Not Found` or shows the old profile.
2. **Monotonic reads violation (moving backward in time).** A user loads a feed and hits Replica A (5 ms behind), seeing a new comment. They refresh; the load balancer sends them to Replica B (2 seconds behind), and the comment vanishes.
3. **Consistent prefix violation.** In partitioned or multi-stream systems, an observer can read a reply before the message it replied to if the two writes arrived out of causal order.
4. **Cache poisoning on miss.** The app updates a row on the primary and deletes its cache key in Redis. A request arrives 5 ms later, misses Redis, reads the *old* row from a lagging read replica, and writes that stale row straight back into Redis for the full TTL (see [Caching basics](../04-caching/caching-basics.md)).

### Strategies for preserving read-after-write consistency

You rarely need strong consistency for *every* read on *every* endpoint. Pick the lightest strategy that protects the flows where staleness breaks user trust or correctness:

| Strategy | How it works | Best for | Trade-off |
|---|---|---|---|
| **Return data in the write response** | `POST`/`PUT`/`PATCH` returns the updated resource; the client updates its UI from that response instead of immediately sending a `GET` | Form saves, profile edits, creating records in SPAs and mobile apps | Zero extra DB load; doesn't cover a manual page reload or a second service reading right after |
| **Route critical / own-data reads to the primary** | Always read sensitive or user-owned state from the primary (auth/permissions, balances, checkout, "my profile"); send public feeds, search and other users' pages to replicas | Clear split between critical writes/reads and high-volume public reads | Primary handles all critical reads; doesn't help if most reads are user-owned |
| **Time-window primary pinning** | After a user writes, store a `last_write_at` timestamp in a cookie, session or Redis; route that user's reads to the primary for the next N seconds (e.g. 5–10 s) | General CRUD apps where a user navigates across several pages right after a write | Simple and scales well, but still fails if a lag spike exceeds the N-second window |
| **Track replication position (LSN / GTID)** | Return the primary's commit position (PostgreSQL WAL LSN or MySQL GTID) in a cookie/header/session; on the next read, pick a replica whose `replay_lsn >= token`, wait briefly (e.g. 20 ms), or fall back to the primary | Systems that need exact freshness guarantees even during lag spikes without pinning all reads to the primary | More routing plumbing; waiting under severe lag shifts read load back to the primary |
| **Sticky replica per user** | Hash `user_id` or `session_id` to route a user to the same replica across requests | Preventing **monotonic read** violations (data disappearing on refresh) | Does not fix read-after-write on its own; needs rerouting when a replica fails |
| **Per-transaction `remote_apply`** | Set `SET LOCAL synchronous_commit = 'remote_apply'` in PostgreSQL for specific critical transactions | Rare writes whose immediate read-on-replica visibility justifies the commit round trip | Adds network + replay latency to those writes; only covers the synchronous standby(s), not other async replicas |

In practice, teams combine them: return the mutated entity in the write response, always hit the primary for auth/billing/cache-miss rebuilds after invalidation, and use either a short primary-pinning window or LSN/GTID tracking for interactive user flows.

### Failover and split-brain

When the primary stops responding, promoting a replica (**failover**) restores writes:

1. **Detect failure.** Health checks notice the primary is unreachable for a timeout window. Too short a timeout triggers false failovers on brief network blips or GC pauses; too long extends downtime.
2. **Choose and promote the best replica.** Pick the replica with the highest applied log position (LSN / GTID) to lose as little data as possible, and promote it to accept writes.
3. **Re-route traffic and re-attach remaining replicas.** Point application connections (via a proxy, virtual IP, or short-TTL DNS) at the new primary and point surviving replicas to stream from it.

Two hazards during failover:

- **Split-brain.** Suppose the old primary didn't actually crash — a network partition merely cut it off from the health checker. The cluster promotes a replica while clients on the other side of the partition keep writing to the old primary. Now **two primaries accept conflicting writes** that are painful or impossible to merge cleanly.
  - **Prevention:** Use a consensus-backed failover manager (such as Patroni backed by etcd/Consul, or managed cloud failover) where a primary must hold a time-bounded **leader lease** agreed by a **quorum** (strict majority of nodes). Combine leases with **fencing** — revoking the old primary's network/storage access, demoting it to read-only, or powering it off (STONITH: Shoot The Other Node In The Head) — before promoting the replacement.
- **Discarded writes after async failover.** Any transaction committed on the old primary that had not yet shipped to the promoted replica is lost when the old primary is rebuilt or rewound (`pg_rewind`). If an external system already saw that commit (for example, a webhook sent an order ID to a payment provider, or Redis cached the row), the database and external system now disagree.

### Multi-primary and leaderless topologies

Single-primary replication covers most relational workloads, but interviewers also ask when other topologies fit:

- **Multi-primary (multi-leader) replication.** Multiple nodes accept writes and replicate asynchronously to each other (for example, one primary per region, or MySQL Group Replication in multi-primary mode). Users get local write latency in each region, and one region can go down without blocking writes elsewhere. The price is **write conflicts**: two regions can update the same row or insert the same unique email concurrently. Resolving conflicts — last-write-wins (which silently drops data), custom merge rules, or CRDTs — is hard, and auto-increment IDs and multi-row constraints no longer work simply. Avoid multi-primary in relational backends unless active-active multi-region writes are a hard requirement.
- **Leaderless (quorum) replication.** Used by Cassandra and DynamoDB-style stores. There is no single primary; a coordinator sends writes to `N` replicas and succeeds once `W` acknowledge, and reads from `R` replicas, returning the newest version (and repairing stale copies in the background with read repair and anti-entropy). Whenever **`W + R > N`** (for example `N = 3, W = 2, R = 2`), the read set and write set share at least one replica that holds the latest write (see [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md)).

## In practice

### Routing reads and writes in application code (Go)

Keep separate connection pools for the primary and the read replica(s), and make routing explicit so a transaction or read-after-write path never accidentally hits a lagging replica:

```go
type DB struct {
	Primary *pgxpool.Pool
	Replica *pgxpool.Pool
}

type primaryKey struct{}

// WithPrimary pins subsequent reads in this request context to the primary
// (for example, inside a write handler or when the user's read-your-writes cookie is fresh).
func WithPrimary(ctx context.Context) context.Context {
	return context.WithValue(ctx, primaryKey{}, true)
}

func (db *DB) ForRead(ctx context.Context) *pgxpool.Pool {
	if db.Replica == nil {
		return db.Primary
	}
	if force, _ := ctx.Value(primaryKey{}).(bool); force {
		return db.Primary
	}
	return db.Replica
}
```

Three rules that keep this pattern safe in production:

- **All transactions that write stay on `Primary`.** Never mix reads from `Replica` inside a write transaction.
- **Guard against dead or lagging replicas.** Wrap `ForRead` with a health/lag check (or let a proxy such as PgBouncer, ProxySQL or RDS Proxy handle it) so that if replica lag crosses your threshold (for example, > 1 second), reads temporarily fall back to the primary or reject non-essential analytics traffic rather than serving wildly stale data.
- **Verify role on connect.** After a failover, a stale connection to the demoted primary will fail writes with `cannot execute ... in a read-only transaction`. In PostgreSQL connection strings, set `target_session_attrs=read-write` on the primary pool so new connections refuse to attach to a read-only standby.

### Monitoring replication lag

Measure lag in **both bytes and time**, and alert before lag becomes user-visible.

**PostgreSQL (run on the primary):**

```sql
SELECT
  application_name,
  state,
  sync_state,
  pg_wal_lsn_diff(sent_lsn, replay_lsn) AS replay_lag_bytes,
  write_lag,
  flush_lag,
  replay_lag
FROM pg_stat_replication;
```

Watch out for a common false alarm when checking lag *from a replica* using `now() - pg_last_xact_replay_timestamp()`: if the primary has received no writes for 10 minutes (quiet staging environment or low-traffic night), that expression reports "10 minutes of lag" even when the replica is completely caught up. Compare `pg_last_wal_receive_lsn() = pg_last_wal_replay_lsn()` first, or inspect `pg_stat_replication` on the primary.

**MySQL 8.4 (run on the replica):**

```sql
SHOW REPLICA STATUS\G
-- Key fields:
--   Replica_IO_Running: Yes     (receiving binlog events from primary)
--   Replica_SQL_Running: Yes    (applying relay log events locally)
--   Seconds_Behind_Source: 0    (lag estimate in seconds)
--   Executed_Gtid_Set / Retrieved_Gtid_Set
```

`Seconds_Behind_Source` compares timestamps between the event currently being applied and the replica's clock; if the network stalls so no new events arrive yet, it can briefly read `0` while actually falling behind. Pairing it with a periodic heartbeat row written on the primary gives a true end-to-end lag reading.

### Per-transaction synchronous commit (PostgreSQL)

You don't have to pay synchronous commit latency on every query in the database. Keep `synchronous_commit = 'on'` (or async) globally and tighten it only inside a transaction whose immediate visibility on the sync standby matters:

```sql
BEGIN;
SET LOCAL synchronous_commit = 'remote_apply';
UPDATE accounts SET plan = 'pro' WHERE id = 42;
COMMIT;
-- When COMMIT returns, the synchronous standby has already applied this row.
```

### Handling PostgreSQL hot standby query conflicts

A classic production surprise on PostgreSQL read replicas: an analytics query runs for 15 minutes on the hot standby while `VACUUM` on the primary removes old row versions and ships those WAL records to the standby. The standby cannot apply the `VACUUM` record without breaking the running query's snapshot.

PostgreSQL resolves the conflict using `max_standby_streaming_delay` (default `30s`): it pauses WAL replay for up to 30 seconds to let the query finish, then **cancels the standby query** with `ERROR: canceling statement due to conflict with recovery`.

- Raising `max_standby_streaming_delay` protects long queries, **at the cost of spiking replication lag** for every other reader on that replica.
- Enabling `hot_standby_feedback = on` tells the primary what row versions the replica still needs so `VACUUM` skips them — preventing query cancellations, **at the cost of table bloat on the primary** while long replica queries stay open.
- **Best practice:** never mix long-running analytics queries with low-latency API traffic on the same read replica. Put reporting on its own dedicated replica.

## Pitfalls

- **Routing reads immediately after writes to an async replica.** Causes "my edit disappeared" bugs, `404`s right after `POST`, and subtle workflow failures. Always protect read-after-write paths explicitly.
- **Caching rows fetched from a lagging replica right after invalidation.** Writing to the primary, deleting Redis, and letting the next miss repopulate Redis from an async replica locks stale data in cache for the full TTL. Route post-write cache rebuilds to the primary or return/write the fresh value directly.
- **Assuming `synchronous_commit = 'on'` in PostgreSQL means immediate replica reads.** `on` waits only for WAL *flush* to disk on the standby, not WAL *replay*. Reads on that standby can still be stale unless you use `remote_apply` or LSN-aware routing.
- **Expecting read replicas to fix write bottlenecks.** Every replica replays 100% of writes. If the primary is write-bound (CPU, disk IOPS or lock contention on `INSERT`/`UPDATE`), replicas won't help — look at indexes, query batching, archiving or sharding.
- **Treating replication as a backup.** Dropped tables and bad bulk `UPDATE`s replicate immediately. Keep automated backups with point-in-time recovery and test restores regularly.
- **Letting an abandoned PostgreSQL replication slot fill the primary's disk.** A physical or logical replication slot tells the primary to keep every WAL segment the replica hasn't consumed yet. If a replica dies and nobody drops its slot, WAL files accumulate until the primary runs out of disk space and crashes. Always set `max_slot_wal_keep_size` and alert on inactive slots.
- **Running heavy reporting on the API read replica.** Long snapshots trigger recovery conflicts (cancelled queries), stall WAL replay (high lag), or — with `hot_standby_feedback` — bloat the primary. Isolate analytics on a separate replica.
- **Ignoring connection recycling after failover.** Long-lived connection pools can stay attached to the demoted primary and throw read-only errors on writes. Configure `target_session_attrs=read-write` (PostgreSQL) or a failover-aware proxy and test failover before an outage forces it.

## Self-check

1. Why doesn't adding read replicas scale write throughput, and why isn't replication a substitute for backups?
2. Compare asynchronous, synchronous, and semi-synchronous replication across write latency, data loss on primary failure (RPO), and availability when a replica fails.
3. A user updates their shipping address (`PUT /profile`), the frontend immediately redirects to `GET /profile`, and the user still sees the old address. What happened, and what are four ways to fix it with their trade-offs?
4. A user posts a comment, refreshes once and sees it, then refreshes again and it disappears. What anomaly is this and how do you stop it?
5. Your service uses cache-aside with Redis and an async read replica. On `UPDATE`, it writes to the primary and deletes the Redis key — yet users keep seeing the old value for the next 10 minutes. Trace the race and explain how to fix it.
6. In PostgreSQL with `synchronous_commit = 'on'`, a transaction commits and 2 ms later a `SELECT` on the synchronous standby still reads the old row. How is that possible, and what setting prevents it?
7. During a network partition, the primary is still alive and serving writes while an automated script promotes a replica. What is this failure called, what damage does it do, and how do real systems prevent it?
8. Why does MySQL 8.4 default to row-based binary logging (`ROW`) instead of statement-based (`STATEMENT`)? Give a SQL example that breaks under statement-based replication.
9. An analyst runs a 20-minute report on your PostgreSQL read replica. Either the report aborts with "canceling statement due to conflict with recovery", or API replication lag spikes to 15 minutes. What is happening, and what is the clean fix?
10. A PostgreSQL read replica goes offline on Friday night, and by Sunday the primary crashes with a 100%-full disk even though table sizes barely grew. What happened, and how do you prevent it?

<details>
<summary>Answers</summary>

1. Every replica still has to apply every write the primary executes, so write capacity stays bounded by the single primary (and shipping logs adds slight overhead to the primary). Replication isn't a backup because logical mistakes — a bad `UPDATE`, an accidental `DELETE` without `WHERE`, or `DROP TABLE` — replicate to every copy almost instantly; you still need backups and point-in-time recovery.
2. **Async:** lowest write latency (commits on local log flush), primary stays available if replicas fail, but recent unshipped commits can be lost on primary failure (non-zero RPO) and replicas lag. **Sync:** zero data loss if the primary dies, but every commit pays a network round trip + standby flush, and writes stall if the sync standby goes down. **Semi-sync:** waits for at least one standby (or a quorum like `ANY 1` of two standbys) so writes get zero-data-loss durability while surviving a single standby failure — and in engines like MySQL semisync or Oracle Maximum Availability, degrades to async if all standbys are unreachable so writes stay available.
3. A **read-after-write violation** caused by replication lag: `PUT /profile` wrote to the primary, and `GET /profile` read from a lagging async replica. Four fixes: (1) **Return the updated profile in the `PUT` response** so the UI renders it without a follow-up `GET` (zero extra DB load, doesn't cover manual reloads); (2) **Route own-profile / critical reads to the primary** (simple and always fresh, puts more read load on the primary); (3) **Time-window primary pinning** via a short cookie/Redis flag after a write (good balance, vulnerable if lag spikes longer than the window); (4) **LSN / GTID tracking** — attach the commit position and only read from a replica that has replayed at least that position, falling back to primary otherwise (exact even under lag spikes, more routing complexity).
4. A **monotonic reads violation**: the first refresh hit a caught-up replica, and the second refresh was load-balanced to a staler replica behind it. Prevent it with **sticky replica routing** (hash `user_id` or `session_id` to pick the same replica per user, with fallback if that replica is down) or by tracking the highest LSN/GTID the user has already seen.
5. After the primary update and Redis `DEL`, a quick reader missed Redis, queried the lagging async replica, got the *old* row, and wrote that stale row back into Redis with a 10-minute TTL. Fixes: serve cache-miss reads shortly after a write from the **primary** (primary pinning or LSN check), update/return the fresh value directly instead of letting a replica refill the cache, or invalidate/refresh cache from a change stream after replica catch-up.
6. `synchronous_commit = 'on'` only waits for the standby to **flush** the WAL record to disk (protecting durability), not to **replay** it into its data pages. Until replay finishes, queries on the standby still see the old version. Setting `synchronous_commit = 'remote_apply'` (globally or per transaction with `SET LOCAL`) makes `COMMIT` wait until the standby has applied the WAL and made it visible to queries.
7. **Split-brain.** Two servers act as primary at once and accept conflicting writes that diverge and can't be merged safely. Prevent it with a **quorum-based consensus failover manager** (like Patroni + etcd) so only a majority partition can hold the leader lease, combined with **fencing** (demoting, cutting network/storage access, or powering off the old primary) before promoting the replacement.
8. Statement-based replication ships the raw SQL string, which produces different rows on primary and replica if the statement is non-deterministic — for example `INSERT INTO tokens VALUES (UUID(), NOW())` or `DELETE FROM jobs WHERE status = 'old' LIMIT 100` (without `ORDER BY`, the engine can pick different 100 rows on each server). Row-based (`ROW`) logs the exact changed row values, guaranteeing identical data on replicas.
9. **Hot standby recovery conflict.** `VACUUM` on the primary removed old row versions and shipped WAL records to the replica, which conflicted with the long-running report's MVCC snapshot. PostgreSQL pauses WAL replay up to `max_standby_streaming_delay` (spiking lag), then cancels the query. Raising the delay worsens API lag; turning on `hot_standby_feedback` stops primary vacuum and risks primary table bloat. The clean fix is to isolate analytics and reporting on a dedicated replica separate from live API traffic.
10. An **inactive PostgreSQL replication slot**. The slot forced the primary to retain every WAL file since Friday so the offline replica could eventually resume, filling the primary's disk until it crashed. Prevent it by setting `max_slot_wal_keep_size` to cap WAL retention (invalidating an overly stale slot instead of crashing the primary) and alerting on inactive slots and WAL disk growth.

</details>

## Related

- [Database indexes](database-indexes.md): the first scaling lever — fix missing indexes and bad query plans before adding read replicas.
- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): how PostgreSQL, MySQL and Oracle use WAL, binary logs and redo logs underneath replication.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): why single-server durability still needs replicas and backups, and how log flushing works on commit.
- [Caching basics](../04-caching/caching-basics.md): how caching compares with read replicas, and how lagging replicas can poison a cache after invalidation.
- [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md): leaderless quorum replication (`W + R > N`) and tunable consistency in Cassandra and DynamoDB.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): monitoring replication lag, standby health and inactive slots alongside latency and saturation metrics.
- Sharding (this section, not written yet): splitting writes and storage horizontally across servers once one primary hits its write limit.
- The CAP theorem (this section, not written yet): why network partitions force replicated systems to choose between consistency and availability.
- Database failure modes (section 09, not written yet): failover, corruption and recovery scenarios across database clusters.
- [Scaling from one server to millions of users](../../system-design/01-foundations/scaling-from-one-server-to-millions-of-users.md): replicas as one step on the path from one server to many.
- [Key-value store](../../system-design/02-building-blocks/key-value-store.md): leaderless replication with quorums, hinted handoff and Merkle trees in a full design.
- [File storage and sync](../../system-design/03-case-studies/file-storage-sync.md): promoting a replica when the metadata primary fails.
- [Concurrency, transactions and data consistency](../19-interview-questions/concurrency-and-data-consistency.md): async failover breaking Redis locks and PACELC consistency trade-offs.
- [APIs, caching and scaling traps](../19-interview-questions/apis-caching-and-scaling-traps.md): offloading heavy reporting queries onto read replicas.

## References

- PostgreSQL: [High availability, load balancing, and replication](https://www.postgresql.org/docs/current/high-availability.html), [Log-shipping standby servers (streaming and synchronous replication)](https://www.postgresql.org/docs/current/warm-standby.html), [Hot standby (query conflicts and `hot_standby_feedback`)](https://www.postgresql.org/docs/current/hot-standby.html), [Replication configuration (`synchronous_commit`, `synchronous_standby_names`, slots)](https://www.postgresql.org/docs/current/runtime-config-replication.html), [Logical replication](https://www.postgresql.org/docs/current/logical-replication.html), [Monitoring stats (`pg_stat_replication`)](https://www.postgresql.org/docs/current/monitoring-stats.html), [Failover](https://www.postgresql.org/docs/current/warm-standby-failover.html).
- MySQL 8.4: [Replication overview](https://dev.mysql.com/doc/refman/8.4/en/replication.html), [Replication formats (`ROW`, `STATEMENT`, `MIXED`)](https://dev.mysql.com/doc/refman/8.4/en/replication-formats.html), [Semisynchronous replication](https://dev.mysql.com/doc/refman/8.4/en/replication-semisync.html), [Replication with Global Transaction Identifiers (GTIDs)](https://dev.mysql.com/doc/refman/8.4/en/replication-gtids.html).
- Oracle Database 23: [Oracle Data Guard protection modes](https://docs.oracle.com/en/database/oracle/oracle-database/23/sbydb/oracle-data-guard-protection-modes.html): Maximum Protection, Maximum Availability and Maximum Performance.
