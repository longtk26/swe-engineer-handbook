---
title: Caching basics
track: backend
section: 04-caching
group: Caching
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-10
---

# Caching basics

> **TL;DR:** A cache keeps a copy of slow-to-fetch or slow-to-compute data in a faster layer (usually memory) so repeat reads skip the database or heavy work. Most backends start with **cache-aside** (check cache, load from the database on a miss, write back with a **TTL** plus random jitter) and invalidate by **updating the database first, then deleting the cache key**. Getting caching right under load means handling the failure modes that break naive caches: **cache stampedes** (request coalescing, locks or early refresh), **cache penetration** (negative caching or Bloom filters), **cache avalanches** (jittered TTLs and circuit breaking), and **stale data** across writes and replicas.

## Why it matters

Database queries take milliseconds and fight over shared CPU, disk I/O and connection pools; an in-memory lookup takes microseconds to a millisecond and scales reads horizontally at a fraction of the cost. For read-heavy endpoints (product pages, user profiles, feature flags, configuration, permissions, expensive aggregations), a well-placed cache cuts latency sharply and protects the primary database from collapsing during traffic spikes.

Caching is also one of the fastest ways to introduce subtle production bugs: stale reads after a write, memory exhaustion, or a database meltdown when a hot key expires. Mid-level backend interviews probe those trade-offs directly: "which caching pattern would you pick and why?", "why delete the cache instead of updating it?", "what happens when a popular key expires under 5,000 RPS?", "what if bots keep requesting IDs that don't exist?", and "what happens when Redis slows down or restarts?"

## How it works

### Where caches sit

Caching happens at several layers between the user and the database. Each layer trades **proximity and speed** against **control over invalidation**:

| Layer | Examples | Latency | Easy to invalidate? | Typical data |
|---|---|---|---|---|
| Client / browser | HTTP cache, mobile disk cache | ~0 ms (local) | Hard — waits for TTL or revalidation | Static assets, user-scoped read responses |
| CDN / edge | CloudFront, Cloudflare, Fastly | 1–20 ms | Moderate (purge APIs take seconds) | Images, JS/CSS, public HTML and `GET` API responses |
| Reverse proxy / gateway | NGINX, Varnish | <1–2 ms | Moderate | Shared anonymous `GET` responses |
| In-process (L1) | App memory (map / LRU library) | Nanoseconds | Hard across many pods | Tiny, hot, read-only or short-TTL data (config, hot keys) |
| Distributed cache (L2) | Redis, Memcached | 0.5–2 ms | Easy (single source of truth per key) | Shared session/entity data across stateless API pods |
| Database internal | PostgreSQL shared buffers, InnoDB buffer pool | Sub-millisecond (inside DB) | Automatic (managed by the DB) | Hot table and index pages |

#### In-process (local) vs distributed cache

On a single server, an in-process cache in RAM avoids network round trips and serialization completely. Once you run multiple stateless API pods behind a load balancer, the trade-offs shift:

| | In-process (local) cache | Distributed cache (Redis / Memcached) |
|---|---|---|
| Lookup speed | Nanoseconds (no network, no JSON/protobuf decode) | ~0.5–2 ms (network hop + serialization) |
| Consistency across pods | Each pod holds its own copy; invalidating one leaves others stale until TTL expires | Every pod reads and deletes the same key |
| Memory efficiency | Data is duplicated in every pod's RAM; cold start on every deploy | Shared memory pool across the fleet; survives app deploys |
| Failure impact | No network dependency; dies only with the pod | Shared dependency — needs timeouts and fallback |
| Best fit | Static config, small immutable lookups, or a 1–5 s L1 shield for hot keys | Shared user/product/catalog state across a stateless fleet |

High-traffic services sometimes combine both into a **two-tier (L1 + L2) cache**: a tiny in-process L1 cache with a very short TTL (1–5 seconds) absorbs extreme read bursts on hot keys, backed by a shared L2 cache (Redis) with a longer TTL.

### Caching patterns

The pattern decides **who talks to the database** on a read or a write.

#### Read patterns

**1. Cache-aside (lazy loading)**

![Cache-aside: the app checks the cache, and on a miss reads the database and fills the cache](diagrams/cache-aside.drawio.svg)

The app makes every call itself. Only keys someone asked for get cached, and if the cache is down the app just reads the database.

- **Fits:** most backends. It's the default.
- **Watch out:** a miss costs three hops (cache, database, cache), and the cache starts cold after a flush.

**2. Read-through**

![Read-through: the app only calls the cache, and the cache loads from the database on a miss](diagrams/read-through.drawio.svg)

Same flow as cache-aside, but the cache layer runs the loader (a caching library, DynamoDB Accelerator, a CDN pulling from its origin). App code only sees the cache.

- **Fits:** CDNs, caching libraries, managed read caches.
- **Watch out:** the cache must know how to load each kind of data, and first reads still miss.

#### Write patterns

**3. Write-through**

![Write-through: one write updates the cache and the database before the reply](diagrams/write-through.drawio.svg)

Every write updates the cache and the database before it returns, so cached keys stay fresh.

- **Fits:** data read right after it's written (session metadata, feature flags).
- **Watch out:** slower writes, and data written once and never read still takes RAM (**cache pollution**).

**4. Write-behind (write-back)**

![Write-behind: the app writes only to the cache, and a worker flushes to the database later in batches](diagrams/write-behind.drawio.svg)

The app writes to the cache and returns at once. A worker flushes the changes later, turning a thousand updates into one database write.

- **Fits:** high-write counters that can lose a few updates (views, likes, telemetry).
- **Watch out:** a crash before the flush loses data, and writes can land out of order. Never use it for money, orders or stock.

**5. Write-around**

![Write-around: writes go only to the database, and the first read loads the key into the cache](diagrams/write-around.drawio.svg)

Writes skip the cache. The next read loads the key the cache-aside way.

- **Fits:** data rarely read soon after it's written (logs, new uploads). Pairs with cache-aside.
- **Watch out:** the first read after every write is a miss.

#### Patterns side by side

| Pattern | Who calls the DB? | Read latency (hit / miss) | Write latency | Consistency | Best fit |
|---|---|---|---|---|---|
| **Cache-aside** | Application | Fast / slow (3 hops) | DB only (+ delete) | Eventual (TTL / delete) | Default for most general-purpose backends |
| **Read-through** | Cache layer | Fast / slow | Separate | Eventual | CDNs, caching libraries and managed read caches |
| **Write-through** | Cache (or app) sync | Fast (warm) | Slow (cache + DB) | High for cached keys | Read-heavy data that is read immediately after write |
| **Write-behind** | Async worker | Fast | Fastest (cache only) | Eventual; loss risk on crash | High-write counters, telemetry, non-critical buffers |
| **Write-around** | Application | Fast / slow after write | DB only | Eventual | Write-heavy data rarely read soon after creation |

### Invalidation and consistency trade-offs

A cache is a second copy of your data, and no transaction ties it to the database. Three timelines show why the standard rule is **update the database, then delete the cache key**.

#### Delete the key, don't overwrite it

![Two writers: the slower cache SET leaves the cache on the old value](diagrams/update-cache-race.drawio.svg)

Two writes can reach the database in one order and the cache in the other. A delete has no order to get wrong, and it skips building a value nobody may read before the next update.

#### Update the database first, then delete

![Delete first: a reader refills the cache with the old value before the write commits](diagrams/delete-first-race.drawio.svg)

Deleting first leaves the key empty for the whole database write, which is slow. Any reader in that window caches the old row.

![Database first: the race needs a reader that pauses longer than a whole write](diagrams/db-first-race.drawio.svg)

Database first can still go wrong, but only when a reader stalls between its `SELECT` and its `SET` for longer than a full write plus delete. That is rare.

#### Closing the remaining gap

| Fix | What it does | Use it when |
|---|---|---|
| **Bounded TTL** | A stale value or a missed delete heals on its own | Always: it's the safety net |
| **Delete after `COMMIT`** | Readers can't refill the cache with the uncommitted old row, and a rollback doesn't waste a delete | Always |
| **Leases** (Facebook Memcache) | A miss gets a token; a delete cancels it, so the stale `SET` is rejected | Staleness really matters |
| **CDC / transactional outbox** | A consumer reads the database's change log (or outbox events) and deletes the keys, with retries | Several services write the same data |
| **Versioned keys** | Bump `catalog:v12` to `v13` instead of deleting thousands of page keys; old keys expire | List and page caches |
| **Read-your-writes** | Right after a write, read the primary (or return the new object) instead of a lagging replica, so the miss can't cache the old row | Misses read from async read replicas |

### TTLs and eviction policies

Every cache has finite RAM. Two mechanisms keep memory bounded and data fresh:

1. **TTL (Time-To-Live):** an expiry duration attached to each key. Short TTLs (seconds to a few minutes) limit staleness at the cost of lower hit ratios; longer TTLs (minutes to hours) protect the database more when paired with explicit invalidation on writes.
   - **Always add TTL jitter:** instead of `TTL = 300s` for every key, use `300s + random(0..60s)`. Without jitter, keys loaded together expire together and slam the database.
2. **Eviction policy:** what the cache drops when it hits its memory limit (`maxmemory` in Redis).

| Policy | What it evicts | Strengths | Weaknesses |
|---|---|---|---|
| **LRU** (Least Recently Used) | Keys not read for the longest time | Strong general default; adapts fast to changing trends | A one-time batch scan can flush out hot working-set keys |
| **LFU** (Least Frequently Used) | Keys read the fewest times (with decay over time) | Protects hot keys from one-off scans | Slow to evict once-popular keys unless frequency decays |
| **FIFO** | Oldest inserted key | Minimal overhead | Evicts frequently used keys just because they were inserted early |
| **Random** | Any key at random | Nearly zero CPU/metadata cost | Lower hit ratio on skewed workloads |
| **Volatile-TTL** | Expiring key with shortest remaining TTL | Drops data about to expire anyway | Ignores access frequency |
| **No eviction** (`noeviction`) | Nothing — returns OOM errors on writes | Protects non-cache data from silent loss | Breaks cache writes if memory fills up |

In practice, Redis uses **approximated LRU and LFU** (sampling a small pool of keys, e.g., 5–10, and evicting the best candidate) rather than maintaining a globally sorted list, avoiding big CPU/memory overhead. A good cache sizes its RAM to hold the **hot working set** (the small fraction of keys receiving most traffic — often 80%+ of reads hit 10–20% of keys) and monitors **hit ratio** (`hits / (hits + misses)`) alongside **eviction rate**. A rising eviction rate with a falling hit ratio means the cache is **thrashing** (evicting keys before they are reused).

### Failure modes and how to mitigate them

Four classic production failures come up in almost every backend caching interview:

| Failure mode | What happens | Primary mitigations |
|---|---|---|
| **Cache stampede** (thundering herd / dogpile) | One hot key expires (or is deleted); hundreds of concurrent requests all miss and run the same expensive DB query at once | Per-pod **request coalescing (`singleflight`)**, **distributed lock/lease** across pods, **probabilistic early refresh**, or **background refresh / stale-while-revalidate** |
| **Cache penetration** | Requests ask for keys that **don't exist** in the DB (deleted IDs, typos, malicious random-ID scans); every request misses the cache and hits the DB | **Negative caching** (cache a short-lived `"not found"` sentinel for 30–60 s), **input validation**, and a **Bloom filter** in front of the cache for huge key spaces |
| **Cache avalanche** | A huge wave of keys expire at the exact same second, or the cache cluster restarts/fails completely, dumping all traffic onto the DB | **TTL jitter**, **HA cache replication**, **circuit breaker + rate/concurrency limits** protecting the DB, **cache warming** on startup, and tiny **L1 fallback** |
| **Hot key (hotkey skew)** | One viral item (a flash-sale product or celebrity profile) sends 90% of traffic to a single cache shard, saturating its CPU or NIC | Tiny **in-process L1 cache** (1–5 s TTL) on API pods, or **replicated/salted keys** (`item:42:copy_0..N`) spread across shards |

#### Choosing a stampede mitigation

1. **Per-pod request coalescing (`singleflight`):** collapses 200 concurrent misses for `product:42` on the *same* API pod into **1** DB call and shares the result with all 200 waiters. Almost free to add and cuts DB load by orders of magnitude, though across 20 pods up to 20 calls can still reach the DB.
2. **Distributed lock / lease:** only the single pod that acquires `SET lock:product:42 <token> NX PX 5000` queries the DB and fills the cache; other pods wait briefly and re-read the cache (or return stale data). Reduces DB load to 1 query fleet-wide, at the cost of extra Redis hops and careful lock-timeout handling so a crashed holder doesn't stall readers.
3. **Probabilistic early expiration (XFetch) / stale-while-revalidate:** store both the value and its soft expiry. When a request reads a key close to expiry, one caller refreshes it in the background (or probabilistically recomputes early — with higher probability the slower the recompute and the closer the expiry) while every other caller immediately receives the existing value. Readers never block on a cold rebuild.

#### Treating cache outages safely

A cache is an **optimization, not the source of truth**. A slow cache node is often more dangerous than a dead one: if every request waits 30 seconds for a hung Redis socket, all HTTP worker goroutines pile up and the API goes down even though the database is fine.

- Set **tight cache timeouts** (typically 20–50 ms for connect/read/write).
- **Fail open to the database** on cache errors, wrapped in a **circuit breaker** and **concurrency/rate limit** so a total cache outage doesn't crush the database.
- Log and emit metrics on cache errors and fallbacks so a broken cache doesn't silently run uncached in production for days.

### What not to cache

Not every slow query belongs in a cache:

- **Broken queries and missing indexes:** caching a slow unindexed query or an N+1 loop hides the bug until a cache miss or flush takes the database down. Fix the query first.
- **Strongly consistent state during writes:** account balances during a debit, seat reservations or inventory deductions must check and update the authoritative database row, not a cached copy.
- **Write-heavy, rarely-read data:** caching keys that are mutated more often than they are read produces a low hit ratio and burns memory evicting useful keys.
- **User-private data under a shared key:** forgetting `tenant_id` or `user_id` in the cache key causes cross-tenant data leaks.
- **Huge payloads:** storing multi-megabyte JSON blobs in Redis saturates network bandwidth and blocks Redis's single-threaded event loop; compress, split by field, or cache only the small summary needed.

## In practice

### Cache-aside in Go with `singleflight`, TTL jitter and negative caching

This repository wrapper handles the four day-one production concerns: a tight cache timeout so a slow cache never stalls requests, per-pod stampede protection with `singleflight`, short negative caching for missing rows, and random TTL jitter to avoid mass expiry:

```go
var (
	errCacheMiss = errors.New("cache miss")
	errNotFound  = errors.New("not found")
)

const notFoundSentinel = "__NOT_FOUND__"

type Cache interface {
	Get(ctx context.Context, key string) ([]byte, error)
	Set(ctx context.Context, key string, val []byte, ttl time.Duration) error
	Delete(ctx context.Context, key string) error
}

type CachedProductRepo struct {
	cache Cache
	db    ProductStore
	group singleflight.Group
}

func (r *CachedProductRepo) GetByID(ctx context.Context, tenantID, id string) (*Product, error) {
	key := fmt.Sprintf("v1:tenant:%s:product:%s", tenantID, id)

	// 1. Check cache with a short timeout; degrade to DB on cache errors.
	cacheCtx, cancel := context.WithTimeout(ctx, 30*time.Millisecond)
	raw, err := r.cache.Get(cacheCtx, key)
	cancel()
	if err == nil {
		if string(raw) == notFoundSentinel {
			return nil, errNotFound
		}
		var p Product
		if json.Unmarshal(raw, &p) == nil {
			return &p, nil
		}
	}

	// 2. Collapse concurrent misses on this pod into one DB read.
	v, err, _ := r.group.Do(key, func() (any, error) {
		p, dbErr := r.db.FindByID(ctx, tenantID, id)
		if errors.Is(dbErr, errNotFound) {
			// Negative cache missing IDs briefly to stop cache penetration.
			_ = r.setWithTimeout(ctx, key, []byte(notFoundSentinel), 30*time.Second)
			return nil, errNotFound
		}
		if dbErr != nil {
			return nil, dbErr
		}
		if b, mErr := json.Marshal(p); mErr == nil {
			ttl := 5*time.Minute + time.Duration(rand.IntN(60))*time.Second // TTL jitter
			_ = r.setWithTimeout(ctx, key, b, ttl)
		}
		return p, nil
	})
	if err != nil {
		return nil, err
	}
	return v.(*Product), nil
}
```

Note one subtlety with `singleflight`: if the first caller cancels its `ctx` halfway through, passing that caller's `ctx` directly into `r.db.FindByID` cancels the shared DB query for every other waiting caller. In latency-sensitive services, detach cancellation with `context.WithoutCancel(ctx)` plus a bounded DB timeout (e.g., 2 seconds) inside `r.group.Do`.

### Write path: commit to the database first, then delete the cache

```go
func (r *CachedProductRepo) UpdatePrice(ctx context.Context, tenantID, id string, cents int64) error {
	// 1. Update and commit the authoritative database record first.
	if err := r.db.UpdatePrice(ctx, tenantID, id, cents); err != nil {
		return err
	}

	// 2. Delete the cache key after commit; log on failure and rely on TTL or async retry.
	key := fmt.Sprintf("v1:tenant:%s:product:%s", tenantID, id)
	delCtx, cancel := context.WithTimeout(ctx, 30*time.Millisecond)
	defer cancel()
	if err := r.cache.Delete(delCtx, key); err != nil {
		slog.WarnContext(ctx, "cache delete failed after db update", "key", key, "err", err)
	}
	return nil
}
```

### Key naming and typical production defaults

Include a **schema version**, **tenant/scope**, **entity**, and **ID** in every key (for example `v1:tenant:42:product:981`). Changing the payload format in a deploy becomes safe and zero-downtime by bumping `v1` to `v2` instead of risking deserialization errors on old cached bytes.

| Setting | Typical starting default | Why |
|---|---|---|
| Pattern | Cache-aside + update DB then delete cache | Simple, safe under cache failure, avoids caching unused writes |
| Cache timeout | 20–50 ms | A slow cache must fail fast rather than stalling API threads |
| TTL + jitter | Base TTL matching staleness tolerance (e.g. 1–15 min) + 10–20% random jitter | Bounds staleness and spreads expirations evenly |
| Negative cache TTL | 30–60 s | Stops penetration on missing IDs without hiding newly created items for long |
| Eviction policy | `allkeys-lru` (or `allkeys-lfu` for skewed workloads with batch scans) | Keeps memory bounded automatically instead of returning OOM errors |
| Stampede protection | `singleflight` per pod; add distributed lock or early refresh for very expensive queries | Protects DB when a hot key expires under burst traffic |
| Metrics to watch | Hit ratio (aim >85–95% for read caches), eviction rate, cache p99 latency, fallback rate | Proves the cache is helping and catches thrashing or silent outages |

## Pitfalls

- **Caching before fixing the database.** Putting Redis in front of an unindexed table scan or an N+1 query masks the bug until a cold start or cache flush brings the database down. Fix indexes and queries first.
- **Invalidating inside an uncommitted transaction.** Deleting the cache before `COMMIT` lets concurrent readers reload and re-cache the old row before your write becomes visible. Always invalidate after commit (or via an outbox/CDC event).
- **Updating the cache directly on every write.** Concurrent writes can finish in one order at the database and the opposite order at the cache, leaving stale data stuck until TTL expiry. Prefer deleting the cache key.
- **Fixed TTLs without jitter.** Loading 100,000 catalog items at startup with `TTL = 1h` guarantees a massive spike every hour on the hour. Always randomize TTLs.
- **No negative caching or validation on lookups by ID.** A scraper or broken client querying non-existent IDs bypasses the cache on every call and saturates the database.
- **Forgetting tenant or user scope in the key.** Caching `GET /settings` under `"settings"` instead of `"v1:tenant:{id}:user:{id}:settings"` leaks private data across accounts.
- **Caching without timeouts or fallback.** Letting a hung cache socket hold connections for 30 seconds turns a cache slowdown into a full API outage.
- **Caching on a read replica right after a write.** A cache miss that reads from a lagging replica can pin stale data into the cache for the full TTL.
- **Leaving Redis on `noeviction` for a pure cache.** Once memory hits `maxmemory`, every `SET` returns an OOM error instead of evicting cold keys.

## Self-check

1. Compare **cache-aside**, **write-through** and **write-behind**. Give one real workload where each fits best — and one workload where write-behind would be dangerous.
2. When a user updates their profile, why is **update DB, then delete cache** usually preferred over **update DB, then update cache**? What race condition can still happen, and how do you limit or prevent it?
3. Why is **delete cache, then update DB** worse than **update DB, then delete cache**?
4. Your app writes to a PostgreSQL primary and serves cache misses from an asynchronous read replica. Users complain they save a change, refresh the page, and see the old version for the next 10 minutes. What happened, and how do you fix it?
5. A viral product page receives 4,000 RPS across 20 API pods. Its cached entry expires at `12:00:00`, and database CPU spikes to 100% for 8 seconds. Name the failure mode and compare three ways to prevent it.
6. An attacker sends 2,000 RPS of `GET /v1/products/<random-uuid>` for IDs that don't exist. Your cache hit ratio drops to 2% and the database locks up. What failure mode is this, and how do you defend against it without filling Redis with garbage?
7. Every night at 03:00 a batch job warms 500,000 product keys with a 24-hour TTL. At 03:00 the next night, database load spikes 10×. Why, and what two changes fix it?
8. Compare **LRU** and **LFU** eviction. Your cache hit ratio drops sharply every hour right after an analytics script scans 200,000 old orders through the same API — which eviction policy helps, and why?
9. Your Redis cluster slows down from 1 ms to 4 seconds per call (packets hang instead of failing fast), and within 30 seconds every API endpoint starts timing out — even endpoints that have a database fallback. Why did the fallback fail to save you, and what fixes it?
10. One celebrity's profile key accounts for 35% of all reads and overloads a single Redis shard even though the rest of the cluster is idle. How do you relieve that hot key?

<details>
<summary>Answers</summary>

1. **Cache-aside:** app reads cache, loads DB on miss, writes cache; best general default (product catalogs, user profiles) because only read data is cached and DB fallback is natural. **Write-through:** writes update cache and DB synchronously; fits read-heavy data that is always read right after creation/update (such as active session metadata or feature flags) where cold misses are costly. **Write-behind:** writes go to cache and flush asynchronously in batches; fits high-write, loss-tolerant counters (page views, telemetry). Write-behind is dangerous for payments, orders or inventory because a cache crash before flush permanently loses committed user actions.
2. Deleting avoids computing and serializing values that may never be read, and prevents the concurrent-write race where Write A commits before Write B, but Write A's slower cache update overwrites Write B's newer value. The remaining race with **update DB, then delete cache** is: Reader A misses and reads old `v1` from DB, Writer B updates DB to `v2` and deletes cache, then Reader A writes stale `v1` back to cache. Limit it with a bounded TTL as a safety net, or prevent it with **leases** (rejecting stale `SET`s after a delete) or versioned/conditional cache writes.
3. With **delete first, then update DB**, the window is much wider: after the cache is deleted, any concurrent reader that arrives before the slow DB update finishes misses the cache, reads the *old* value from the DB, and writes that old value straight back into the cache — pinning stale data for the full TTL.
4. After the user saved to the primary and deleted the cache, their immediate reload missed the cache and queried the **asynchronous read replica** before replication caught up. That miss loaded the *old* row from the replica and wrote it into the cache with a 10-minute TTL. Fixes: return the updated resource directly in the write response, route cache-miss reads shortly after a write to the primary (read-your-writes), shorten TTLs, or invalidate/update cache from a change stream triggered *after* replica catch-up.
5. **Cache stampede** (thundering herd). Three mitigations: (1) **Per-pod `singleflight`** collapses concurrent misses on each pod into 1 DB call (at most 20 calls instead of 4,000, minimal code); (2) **Distributed lock/lease** in Redis lets only 1 pod across the whole fleet rebuild while others wait briefly or serve stale (1 DB call total, higher complexity); (3) **Probabilistic early expiration / stale-while-revalidate** refreshes the hot key before hard expiry so readers never wait on a miss at all.
6. **Cache penetration** — non-existent keys always miss the cache and hit the DB. Defenses: validate key format/bounds up front, use **negative caching** with a short TTL (30–60 s) so repeated lookups for the same bad ID hit the cache, and if the attacker generates millions of *unique* random IDs (which would bloat memory under negative caching), place a **Bloom filter** (or rate limit) in front of the cache so guaranteed-non-existent IDs are rejected without touching the cache or DB.
7. **Cache avalanche** caused by synchronized expiration: all 500,000 keys expire at the exact same second 24 hours later. Fix it by adding **random TTL jitter** (e.g., 24 h ± 2 h) so expirations spread smoothly over hours, and protect the database with **concurrency limits / circuit breakers** (or staggered background refresh) in case the cache ever restarts all at once.
8. **LRU** evicts keys not used recently; **LFU** evicts keys used least frequently (with decay). During the hourly scan of 200,000 cold orders, LRU treats all 200,000 newly read rows as "most recently used" and evicts the genuinely hot working set. Switching to **LFU** (such as Redis `allkeys-lfu`) keeps frequently accessed hot keys in memory while single-use scan rows are evicted quickly — and ideally, bypass the cache for batch analytics scans altogether.
9. The fallback only runs *after* the cache call returns an error. With no tight timeout (or a 30-second default), every API request sits blocked for 4 seconds waiting on Redis, exhausting HTTP worker goroutines and upstream load balancer timeouts before the DB fallback ever runs. Fix it with a **strict short timeout** (20–50 ms) on every cache call plus a **circuit breaker** that stops calling the unhealthy cache temporarily (and concurrency limits on DB fallback so the DB isn't flooded).
10. Add a tiny **in-process L1 cache** (1–5 s TTL) on the API pods so almost all reads for that hot key are served from local RAM without touching Redis, or **replicate the key across shards** (`profile:123:copy_0` … `copy_9`) and pick a random copy on reads (deleting all copies on writes).

</details>

## Related

- HTTP caching (this section, not written yet): `Cache-Control`, `ETag`, `304 Not Modified` and shared CDN/proxy caches.
- Server-side caching: Redis and Memcached (this section, not written yet): comparing Redis and Memcached internals, data structures, persistence and sharding.
- [The N+1 problem](../01-relational-databases/n-plus-one-problem.md): why you fix N+1 queries and indexes before putting a cache in front of the database.
- [Database indexes](../16-scaling-databases/database-indexes.md): fixing slow scans and missing indexes before adding a cache layer.
- [REST](../02-apis/rest.md): safe/idempotent `GET` requests, `ETag` headers and designing cache-friendly API responses.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): event-driven cache invalidation and using a transactional outbox to avoid dual-write bugs.
- [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md): using an in-memory key-value store alongside a relational primary database, and how caching compares with read replicas.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): tracking cache hit ratio, eviction rate, miss latency and fallback spikes in metrics and traces.
- [Throttling and rate limiting](../18-building-for-scale/throttling-and-rate-limiting.md): protecting the database during a cache outage or avalanche, plus shared patterns like TTLs, jitter and fail-open timeouts.
- [Data replication](../16-scaling-databases/data-replication.md): how asynchronous read replicas cause stale-read bugs when combined with caching.
- [Circuit breakers](../18-building-for-scale/circuit-breakers.md): failing fast when a cache slows down, paired with short timeouts and bounded fallback concurrency.
- Graceful degradation (section 18, not written yet): serving reduced responses under overload or dependency failure.
- [Scaling from one server to millions of users](../../system-design/01-foundations/scaling-from-one-server-to-millions-of-users.md): where the cache sits as a system grows.
- [Consistent hashing](../../system-design/02-building-blocks/consistent-hashing.md): spreading keys over cache servers so adding one doesn't empty the cache.
- [URL shortener](../../system-design/03-case-studies/url-shortener.md): caching links that never change, for the redirect path.
- [News feed](../../system-design/03-case-studies/news-feed.md): feeds cached as lists of post IDs, with separate caches for posts, users and counters.
- [Search autocomplete](../../system-design/03-case-studies/search-autocomplete.md): an in-memory trie cache in front of a trie store, plus browser caching of suggestions.
- [Video streaming platform](../../system-design/03-case-studies/video-streaming.md): caching metadata read on every watch, and CDN caching of segments.
- [File storage and sync](../../system-design/03-case-studies/file-storage-sync.md): invalidating cached metadata after a commit.
- [Combining a hash map and a linked list](../../dsa/07-linked-list/combining-a-hash-map-and-a-linked-list.md): how an LRU cache gets O(1) lookups and evictions.
- [APIs, caching and scaling traps](../19-interview-questions/apis-caching-and-scaling-traps.md): senior interview questions on cache-aside stale races, `singleflight` and stampedes.

## References

- [Database Caching Strategies Using Redis (AWS Whitepaper)](https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/welcome.html): cache-aside (lazy loading), write-through, TTLs, invalidation and Redis scaling patterns.
- [Cache-Aside Pattern (Microsoft Azure Architecture Center)](https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside): step-by-step cache-aside flow, lifetime management, eviction and consistency considerations.
- [Key eviction (Redis Docs)](https://redis.io/docs/latest/develop/reference/eviction/): `maxmemory`, `noeviction`, approximated LRU/LFU policies and how eviction works under load.
- [Scaling Memcache at Facebook (Nishtala et al., USENIX NSDI '13)](https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala): leases for stampede and stale-set prevention, cold cluster warm-up and large-scale distributed caching lessons.
- [Optimal Probabilistic Cache Stampede Prevention (Vattani et al., VLDB '15)](http://www.vldb.org/pvldb/vol8/p886-vattani.pdf): the XFetch algorithm for probabilistic early recomputation without distributed locks.
- [golang.org/x/sync/singleflight (Go package documentation)](https://pkg.go.dev/golang.org/x/sync/singleflight): duplicate call suppression (`Group.Do`, `DoChan`, `Forget`) for per-process request coalescing.
- [RFC 9111: HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111): standard semantics for HTTP client and shared proxy/CDN caches.
