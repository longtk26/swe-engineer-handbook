---
title: Concurrency, transactions and data consistency
track: backend
section: 19-interview-questions
group: Above Mid-Level
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Concurrency, transactions and data consistency

> **TL;DR:** Above mid-level, interviewers assume you know ACID definitions and test how data breaks under concurrency: lost updates under `Read Committed`, duplicate job workers, Redis distributed locks broken by GC pauses, and dual-write bugs between a database and a message broker. Strong answers start from the **invariant** (e.g. inventory never drops below zero), pick the right lock or isolation pattern, and name its latency or complexity trade-off.

## The problem

A flash sale launches with 1 item left in stock, and 500 buyers click **Buy** in the same second. Your handler runs `SELECT stock FROM items WHERE id = 1`, checks `stock > 0` in application code, then runs `UPDATE items SET stock = stock - 1`. At the end of the second, `stock` is `-47`, two background workers processed the same payout twice, and 12 paid orders never emitted a Kafka event.

None of those bugs happen on a developer laptop with one request at a time. All of them happen because application-level checks, default isolation levels and separate network writes are not atomic under concurrent traffic.

*How do we protect data invariants across concurrent threads, database transactions and separate services?*

## How it works

Every concurrency interview question maps to one of four failure patterns: a single-row race, a queue polling race, a broken distributed lock, or a split write across two systems.

### 1. Lost updates and inventory oversells

Reading a balance in application memory, checking it and writing it back in a second query breaks under `Read Committed` (the default in PostgreSQL and Oracle): two transactions read `stock = 1` at the same instant and both decrement it.

| Fix | SQL pattern | Trade-off |
|---|---|---|
| **Atomic conditional update** | `UPDATE items SET stock = stock - 1 WHERE id = 1 AND stock > 0` | Fastest for simple counters; database takes a brief row lock and you check `rows_affected == 1` |
| **Optimistic locking (OCC)** | `UPDATE accounts SET balance = $1, version = version + 1 WHERE id = $2 AND version = $3` | No lock held across think-time; caller must retry on `0 rows affected` — thrashes under hot contention |
| **Pessimistic locking** | `SELECT stock FROM items WHERE id = 1 FOR UPDATE` inside a transaction | Serializes hot rows with zero wasted retries; holds locks longer and risks deadlocks if lock order varies |
| **Serializable / Repeatable Read** | `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE` | Prevents write skew across multiple rows; causes serialization errors (`40001`) that the app must retry |

### 2. Safe SQL job queues (`SKIP LOCKED`)

When two background workers run `SELECT id FROM jobs WHERE status = 'pending' LIMIT 10` under `Read Committed`, both see the exact same 10 rows and execute the same jobs twice.

Using `SELECT ... FOR UPDATE SKIP LOCKED` inside a short transaction locks the rows worker 1 picks and tells worker 2 to skip locked rows instead of blocking behind them. Both PostgreSQL and MySQL (8.0+) support `SKIP LOCKED`, turning a table into a race-free work queue for moderate throughput.

### 3. Why distributed locks fail without fencing tokens

A common senior follow-up: *"You guard a billing job with Redis `SET lock_key token NX PX 30000`. Why can two workers still write to the database at the same time?"*

![Step-by-step fencing token race: Client 1 pauses in GC, its lease expires, Client 2 gets token 34, and storage rejects Client 1's stale token 33](diagrams/fencing-token-race.gif)

**In short:** a lock lease expires by wall-clock time, so a paused worker (GC pause, CPU starvation or network delay) can wake up believing it still owns the lock — only a monotonically increasing **fencing token** checked by the storage layer blocks the stale write.

1. **Client 1 acquires lease (token 33):** the lock service (such as etcd or ZooKeeper) grants the lease with strictly increasing token `33`.
2. **Client 1 freezes in GC pause:** its process stops for 35 seconds, longer than the 30-second TTL, without realizing time passed.
3. **Lease expires → Client 2 gets token 34:** the lock service hands the lock to Client 2 with token `34`.
4. **Client 2 writes with token 34:** storage accepts the write and records `last_token = 34`.
5. **Client 1 wakes and writes token 33:** storage compares `33 < 34` and **rejects** the stale write, preserving the invariant.

Redis master-replica failover adds a second trap: if a master crashes before replicating `SET NX` asynchronously to its replica, the promoted replica hands the same lock to a second client. Use Redis locks only for **efficiency** (avoiding duplicate work), never for **correctness** unless backed by fencing tokens or database uniqueness constraints.

### 4. Multi-service writes: Transactional Outbox and Sagas

Writing to PostgreSQL and then calling `kafka.Publish(event)` is a **dual-write bug**: if the process crashes or Kafka times out right after `COMMIT`, the order exists in the database with no event — and reversing the order can publish an event for a rolled-back transaction.

![Dual write failing when the broker call drops after commit, compared with the transactional outbox committing both data and event atomically](diagrams/outbox-vs-dual-write.drawio.svg)

**In short:** instead of calling two systems in one handler, write the domain row and its outbox event inside the **same local database transaction**, then relay the outbox asynchronously.

1. **Broken dual write:** the app commits the order, then tries to publish to Kafka; a crash in between permanently drops the event.
2. **Transactional outbox:** the app writes `orders` and `outbox_events` in one ACID transaction — either both commit or neither does.
3. **Async relay:** a background poller (or CDC tool like Debezium reading the WAL/binlog) publishes outbox rows to the broker with **at-least-once** delivery; consumers deduplicate by `event_id`.

When a workflow spans multiple services (Inventory → Payment → Shipping) and two-phase commit (2PC) is rejected for blocking availability, use a **Saga**: each step runs a local transaction and defines a **compensating transaction** (undo action) if a later step fails. Orchestration (one coordinator) is easier to debug and monitor than choreography (services reacting to each other's events), and explicit states (`PENDING`, `RESERVED`, `CANCELLED`) hide temporary inconsistency from users.

## In practice

Claiming a job safely with `SKIP LOCKED` and enforcing a fencing token in PostgreSQL:

```sql
-- Safe worker claim: never blocks on rows claimed by another worker
WITH next_job AS (
  SELECT id FROM jobs
  WHERE status = 'pending' AND run_at <= now()
  ORDER BY run_at
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE jobs SET status = 'running', locked_at = now()
FROM next_job WHERE jobs.id = next_job.id
RETURNING jobs.*;

-- Storage-side fencing check: reject any stale worker with an older token
UPDATE billing_accounts
SET balance = balance - $1, last_fence_token = $2
WHERE id = $3 AND last_fence_token < $2;
```

## Pitfalls

- **Treating Redis locks as absolute mutual exclusion.** Without a storage-side fencing token or unique constraint, GC pauses and async failover still allow concurrent writes.
- **Locking rows in inconsistent order.** Transaction A locking row 1 then row 2 while Transaction B locks row 2 then row 1 triggers deadlocks; always lock IDs in sorted ascending order.
- **Holding DB transactions open across HTTP calls.** Calling a payment gateway inside `BEGIN ... COMMIT` pins a database connection and row locks for seconds, exhausting the pool under load.
- **Forgetting idempotent consumers with an outbox.** An outbox relay guarantees *at-least-once* delivery (it may crash after publishing and before marking the row sent), so every consumer must tolerate duplicates.

## Self-check

1. In a flash sale, `SELECT stock` then `UPDATE stock = stock - 1` oversells to `-45`. Why does `Read Committed` allow it, and how do atomic updates, OCC and `FOR UPDATE` compare?
2. Two worker pods poll a `jobs` table and process the same row twice. How do you fix this in SQL?
3. How can a Redis lock with a 30s TTL still allow two workers to overwrite the same record, and how do **fencing tokens** stop it?
4. Why does "commit to PostgreSQL, then publish to Kafka" drop events, and how does the **Transactional Outbox** fix it?
5. Why avoid **2PC** across microservices, and how does a **Saga** recover when Payment fails after Inventory reserved stock?
6. What is **write skew**, and why doesn't `Repeatable Read` (Snapshot Isolation) stop it?

<details>
<summary>Answers</summary>

1. Under `Read Committed`, concurrent transactions read the same committed `stock = 1` before either writes, causing a **lost update**. An **atomic conditional update** (`WHERE stock > 0`) is fastest for counters; **OCC** (`WHERE version = $v`) avoids holding locks across logic but retries under contention; **`FOR UPDATE`** serializes hot rows at the cost of lock waits and deadlock risk.
2. Wrap the claim in a transaction with `SELECT ... FOR UPDATE SKIP LOCKED LIMIT N` and update those rows to `running`. Concurrent workers skip locked rows instead of double-claiming or blocking.
3. Worker 1 gets the lock (`token 33`), pauses 35s in GC, and its 30s TTL expires. Worker 2 gets `token 34` and writes. Worker 1 wakes and overwrites it. With **fencing tokens**, storage tracks `last_fence_token` and rejects any write with `token <= last_fence_token`.
4. A crash or timeout between `COMMIT` and `Publish` permanently loses the event (reversing the order can publish an uncommitted event). The **Transactional Outbox** writes domain data and an outbox row in *one* ACID transaction; a relay/CDC publishes it asynchronously with at-least-once delivery, requiring **idempotent consumers**.
5. 2PC holds locks across services while waiting on a coordinator, harming availability and latency if any node stalls. A **Saga** runs local transactions and executes a **compensating transaction** (release inventory) on failure, exposing explicit states (`PENDING`, `CANCELLED`).
6. Two transactions read overlapping rows, verify a shared invariant, and update *different* rows (e.g. two on-call doctors both go off-call leaving 0). Because their write sets are disjoint, Snapshot Isolation detects no row conflict. Fix with `SERIALIZABLE` isolation or locking a shared parent row with `FOR UPDATE`.

</details>

## Related

- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): isolation levels, dirty/non-repeatable/phantom reads and MVCC.
- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): MVCC, row locking and gap locks in PostgreSQL, MySQL and Oracle.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): at-least-once delivery, outbox relays and consumer deduplication.
- [Data replication](../16-scaling-databases/data-replication.md): async replication lag and failover anomalies.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): why splitting databases forces sagas and eventual consistency.

## References

- [How to do distributed locking (Martin Kleppmann)](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html): why GC pauses and clock drift break lease locks, and how fencing tokens fix them.
- [Transaction Isolation (PostgreSQL Documentation)](https://www.postgresql.org/docs/current/transaction-iso.html): `Read Committed`, `Repeatable Read`, `Serializable` and write skew behavior.
- [Explicit Locking and `SKIP LOCKED` (PostgreSQL Documentation)](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE): row-level locks and `FOR UPDATE SKIP LOCKED` semantics.
- [Pattern: Transactional Outbox (Microservices.io)](https://microservices.io/patterns/data/transactional-outbox.html) and [Pattern: Saga (Microservices.io)](https://microservices.io/patterns/data/saga.html): atomic DB-plus-event publishing and compensating transactions.
- [Distributed Locks with Redis (Redis Documentation)](https://redis.io/docs/latest/develop/use/patterns/distributed-locks/): `SET NX PX`, Redlock design and replication caveats.
