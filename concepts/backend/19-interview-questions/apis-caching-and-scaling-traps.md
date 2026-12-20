---
title: APIs, caching and scaling traps
track: backend
section: 19-interview-questions
group: Above Mid-Level
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# APIs, caching and scaling traps

> **TL;DR:** Senior API and data-layer interviews probe what happens at scale: duplicate payments from client retries, stale values stuck permanently in Redis from a cache-aside race, cache stampedes crushing the database when one hot key expires, write slowdowns from over-indexing, and app autoscaling crashing PostgreSQL with `too many connections`. Every fix balances latency, consistency and operational complexity.

## The problem

A payment endpoint succeeds on the server, but the response drops on a mobile network; the client retries `POST /payments` and charges the customer twice. The same evening, a hot product key expires in Redis, 4,000 concurrent requests stampede PostgreSQL, and autoscaling from 10 to 50 API pods crashes the database with `FATAL: too many connections`.

None of these are exotic edge cases — every growing backend hits them. Interviewers use them to check whether you understand how retries, caches, indexes and connection pools behave under real concurrency.

*How do we keep write APIs idempotent, caches fresh and stampede-proof, and databases alive as application servers scale out?*

## How it works

Four production traps dominate above-mid-level API, caching and scaling interviews.

### 1. Making `POST` writes idempotent

A network timeout tells the client nothing about whether the server committed the write. To make retries safe on non-idempotent mutations like charges or orders, require a client-generated **`Idempotency-Key`** (usually a UUID).

1. **Unique key + atomic transaction:** store `(idempotency_key, request_hash, status, response_body)` in the same database transaction as the business write, enforced by a `UNIQUE` constraint on `idempotency_key`.
2. **Duplicate while in flight:** if a retry arrives before the first request finishes, the unique constraint or row lock blocks it — return `409 Conflict` (retry later) rather than running the work twice.
3. **Duplicate after completion:** return the exact stored status code and response body without re-running side effects.
4. **Payload mismatch guard:** hash the normalized request body; if a client reuses the same key with a different amount or recipient, return `422` or `400` to prevent silent bugs.

### 2. Cache-aside stale races and stampedes

Even when writes delete the Redis key *after* updating PostgreSQL, concurrent reads and writes can leave stale data stuck in the cache until its TTL expires.

![Cache-aside race: Thread A misses cache and reads old DB value, Thread B updates DB and deletes cache, then slow Thread A writes the old value back into Redis](diagrams/cache-aside-stale-race.drawio.svg)

**In short:** a slow read-miss that fetched the old database row before a write can wake up *after* the write's cache delete and repopulate Redis with stale data.

1. **Thread A misses cache** and queries PostgreSQL, reading `price = $10`.
2. **Thread B updates PostgreSQL** to `price = $15` and immediately deletes the Redis key.
3. **Thread A finishes late** and writes its stale `$10` into Redis — now every reader sees `$10` until TTL expires.

How to defend against cache races and **cache stampedes** (thousands of concurrent requests missing a freshly expired hot key at once):

| Cache failure | Mitigation | Trade-off |
|---|---|---|
| **Stale cache-aside race** | Short TTL ceiling, versioned keys, delayed double delete, or **CDC invalidation** (WAL/binlog → Kafka → Redis) | Short TTL limits blast radius; CDC guarantees ordering at higher pipeline complexity |
| **Cache stampede (thundering herd)** | **Request coalescing (`singleflight`)** per pod or distributed mutex on rebuild; **probabilistic early expiration** (refresh slightly before TTL) | Coalescing collapses 5,000 DB queries to 1 per pod; waiting callers share latency of the single miss |
| **Cache penetration** (queries for non-existent IDs) | **Negative caching** (cache `"NOT_FOUND"` with a short 30–60s TTL) or a **Bloom filter** in front of the cache | Prevents attackers from bypassing Redis with random IDs; must evict negative entries on insert |

### 3. B-tree leftmost prefix and index write amplification

Mid-level engineers often add a new index for every slow query until writes crawl. On a table handling 5,000 inserts/sec, every secondary index adds another B-tree traversal, page split risk, WAL volume and lock contention on every `INSERT`, `UPDATE` and `DELETE`.

Two rules interviewers test on B-tree indexes:

- **Leftmost prefix rule:** a composite index on `(tenant_id, status, created_at)` speeds up filters on `(tenant_id)`, `(tenant_id, status)`, and `(tenant_id, status, created_at)`, but **cannot** efficiently serve a query filtering only on `created_at`. Put equality columns first, range columns (`>`, `BETWEEN`) last.
- **Covering indexes:** including the selected columns (`INCLUDE (total)` in PostgreSQL) lets the engine answer via an **Index-Only Scan** without fetching heap pages, cutting random disk I/O without adding another index.

### 4. Connection pool explosion and hot shards

Adding application pods does not scale a relational database's connection limit. PostgreSQL forks a dedicated OS backend process per connection (consuming memory and causing context-switch thrashing above a few hundred active sessions); MySQL allocates a thread and buffers per connection.

![50 app pods each holding 50 connections exhausting PostgreSQL max_connections, versus PgBouncer transaction pooling multiplexing them onto 40 DB connections](diagrams/connection-pool-explosion.drawio.svg)

**In short:** 50 stateless pods × 50 pooled connections equals 2,500 database connections — deploy a connection pooler like **PgBouncer** in **transaction pooling** mode so thousands of app sockets share ~40–100 real database connections.

1. **Without a pooler:** autoscaling from 10 to 50 pods multiplies open DB connections 5× and hits `max_connections` even while CPU looks fine.
2. **With PgBouncer (transaction mode):** a server connection is borrowed only while a transaction runs and returned immediately on `COMMIT`/`ROLLBACK`.
3. **Caveat of transaction pooling:** session-level state (session `SET` variables, `LISTEN/NOTIFY`, session-scoped prepared statements unless enabled) does not persist across transactions.

**Hot shard (celebrity tenant) trap:** if you shard by `tenant_id` and one enterprise tenant drives 50% of traffic, one shard melts while others sit idle. Mitigate by moving heavy tenants onto **dedicated shards** via a tenant-to-shard lookup directory, caching hot read keys at the routing tier, or appending a **write salt** (`tenant_id#0..9`) for append-only data (at the cost of scatter-gather reads).

## In practice

Coalescing a cache stampede inside a Go service using `golang.org/x/sync/singleflight`:

```go
var group singleflight.Group

func (s *ProductService) GetProduct(ctx context.Context, id string) (*Product, error) {
	if p, ok := s.cache.Get(ctx, id); ok {
		return p, nil
	}
	// Only one goroutine per pod queries PostgreSQL for the same missing key.
	v, err, _ := group.Do(id, func() (any, error) {
		p, err := s.repo.FindByID(ctx, id)
		if err != nil {
			return nil, err
		}
		_ = s.cache.Set(ctx, id, p, 5*time.Minute+jitter(30*time.Second))
		return p, nil
	})
	if err != nil {
		return nil, err
	}
	return v.(*Product), nil
}
```

Adding small random **TTL jitter** (`+jitter(30s)`) prevents thousands of keys loaded together from expiring at the exact same second.

## Pitfalls

- **Storing idempotency keys only in Redis.** If Redis evicts the key under memory pressure or loses it on failover, a late client retry executes the payment a second time. Store durable idempotency records in the same transactional database as the write.
- **Deleting cache *before* updating the database.** Deleting first widens the race window dramatically: any concurrent reader during the DB write immediately repopulates the cache with old data.
- **Indexing low-cardinality boolean columns alone.** An index on `is_active` (50% true) rarely helps and hurts every write; use a **partial index** (`WHERE is_active = true`) when only a tiny fraction of rows match.
- **Setting huge per-pod DB pool sizes.** Giving each pod 100 connections rarely improves throughput (a DB with 16 cores finishes work faster with ~30–60 active connections than with 1,000 fighting over CPU and locks).

## Self-check

1. How does an **`Idempotency-Key`** table handle (a) a retry after commit, (b) a concurrent in-flight retry, and (c) reusing the key with a different amount?
2. You update PostgreSQL first, then delete the Redis key. How can stale data *still* get stuck in Redis?
3. A hot key expires and 5,000 requests hit PostgreSQL at once. Compare **singleflight**, **TTL jitter**, and **probabilistic early expiration**.
4. Given an index on `(status, created_at, user_id)`, which queries use it well: (a) `status = 'paid' AND created_at > ...`, (b) `user_id = 42`, (c) `status = 'paid' AND user_id = 42`?
5. Why does adding reporting indexes double checkout write latency, and how do you fix it?
6. Why does scaling from 10 to 50 API pods trigger PostgreSQL `too many connections`, and what does **PgBouncer transaction pooling** break?

<details>
<summary>Answers</summary>

1. (a) Return the saved status and response body from the completed key row without re-charging. (b) A `UNIQUE` constraint blocks the concurrent insert — return `409 Conflict` so the client retries shortly. (c) Compare the incoming payload hash to the stored `request_hash` and reject mismatches with `400`/`422`.
2. Thread A misses Redis and reads old `$10` from DB; Thread B updates DB to `$15` and deletes Redis; slow Thread A writes `$10` back to Redis. Bound blast radius with short TTLs, or eliminate with versioned keys / ordered CDC invalidation.
3. **Singleflight** collapses concurrent misses on one key into one DB fetch per pod. **TTL jitter** spreads expiration across *many* keys. **Probabilistic early expiration** refreshes hot keys *before* TTL hits zero so callers avoid the miss spike.
4. (a) Uses `(status, created_at)` cleanly (equality then range on the leftmost prefix). (b) Full scan — `user_id` is not leftmost. (c) Uses `status` only and filters the rest; `(status, user_id, created_at)` serves equality-first much better.
5. Every write updates the heap *and* every secondary B-tree index (extra I/O, page splits, WAL, lock contention). Drop unused indexes, use partial/covering indexes sparingly, and move reporting to a **read replica** or analytics store via CDC.
6. 50 pods × 50 pooled connections demands 2,500 DB backend processes, exceeding `max_connections`. **PgBouncer** multiplexes thousands of sockets onto ~40–100 active DB sessions, but breaks session-scoped state (session `SET` variables, temp tables, `LISTEN/NOTIFY`) across transactions.

</details>

## Related

- [Caching basics](../04-caching/caching-basics.md): cache-aside, write-through, eviction policies and TTLs.
- [Database indexes](../16-scaling-databases/database-indexes.md): B-tree structure, composite indexes and covering scans.
- [REST](../02-apis/rest.md): idempotency keys, `409 Conflict`, `422` and safe retries.
- [The N+1 problem](../01-relational-databases/n-plus-one-problem.md): ORM query amplification on read endpoints.
- [Data replication](../16-scaling-databases/data-replication.md): offloading reporting queries onto read replicas.

## References

- [Making retries safe with idempotent APIs (Amazon Builders' Library)](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/): idempotency keys, payload validation, state storage and expiry.
- [PgBouncer Documentation](https://www.pgbouncer.org/): session, transaction and statement pooling modes for PostgreSQL.
- [golang.org/x/sync/singleflight (Go Package Documentation)](https://pkg.go.dev/golang.org/x/sync/singleflight): request coalescing to stop cache stampedes in Go services.
- [PostgreSQL Indexes Documentation](https://www.postgresql.org/docs/current/indexes.html): B-tree multicolumn leftmost rules, partial indexes and index-only scans.
