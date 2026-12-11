---
title: Key-value store
track: system-design
section: 02-building-blocks
group: Building block
source: System Design Interview, vol. 1, chapter 6
status: draft
last_reviewed:
---

# Key-value store

> **TL;DR:** A distributed key-value store spreads keys over many servers with [consistent hashing](consistent-hashing.md) and keeps each key on N servers (usually 3). Any server can take a request and act as its **coordinator**: a write succeeds once W replicas confirm it, a read once R replicas answer, and choosing W + R > N makes every read see the latest successful write. The main decision is trading consistency against availability: a highly available store keeps accepting writes during failures and resolves the conflicting versions later, using gossip to detect failures, hinted handoff to cover short outages and Merkle trees to repair replicas.

## Requirements

**Functional**

- "What does the API look like?" `put(key, value)` and `get(key)`. No queries over values, no joins, no transactions across keys.
- "How big are keys and values?" Keys under 200 bytes; values small, under 10 KB on average (sessions, shopping carts, user settings).
- "Can a value be updated by two clients at once?" Yes, for example the same cart from a phone and a laptop.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 1 billion keys today, growing; 200,000 reads and 50,000 writes per second at peak |
| Latency | Single-digit milliseconds for a read or write |
| Availability | Keep accepting reads and writes when servers, or a whole data centre, fail |
| Consistency | Tunable: eventual by default, stronger for the callers that ask for it |
| Scaling | Add or remove servers without downtime, and without moving most of the data |

**Out of scope:** secondary indexes, range scans across keys, and transactions over several keys.

## Estimation

| Assumption | Value |
|---|---|
| Keys | 1 billion |
| Average key plus value | 2 KB |
| Replicas | 3 |
| Usable disk per server (rule of thumb, leaving room for compaction) | 1 TB |

- **Data:** 1 B × 2 KB = **2 TB**, or **6 TB** with three replicas.
- **Servers for storage:** 6 TB ÷ 1 TB = 6. For throughput, 250,000 operations per second, each touching 2 or 3 replicas, is about 600,000 replica operations per second; at a few tens of thousands per server, that's **15 to 20 servers**. Throughput, not disk, sets the size of the cluster.
- **Growth:** at 10% more keys a year, add a server every few months, so adding one must be routine.

## API and data model

```text
put(key, value, context) → ok
get(key) → [(value, context), …]
```

`context` carries the version of the value the client read. A `get` can return more than one value when replicas hold conflicting versions; the client merges them and writes the result back with the combined context.

| Data | Where | Shape |
|---|---|---|
| Key → value, plus its version | On N servers, chosen on the ring | Raw bytes; the store doesn't look inside |
| Ring and membership | On every server, shared by gossip | Servers, their virtual nodes and whether they're alive |

## High-level design

![A client sends a write to any server, which acts as coordinator and forwards it to the three replicas that own the key on the ring; the write succeeds once two of them confirm](diagrams/kv-quorum-write.drawio.svg)

No server is special: each one can coordinate any request, store data and gossip about the others, so there's no single point of failure.

1. **Partition:** keys go to servers by [consistent hashing](consistent-hashing.md) with virtual nodes, so servers can join and leave while moving only a small share of the keys.
2. **Replicate:** a key is stored on the first N distinct servers clockwise from its hash (N = 3 here), placed in different racks or data centres where possible.
3. **Write:** the client (or a load balancer) sends `put` to any server. That server, the coordinator, forwards it to the N replicas and answers the client once W of them confirm.
4. **Read:** the coordinator asks the replicas and answers once R of them reply, returning the newest version, or all versions when they conflict.
5. **Keep in sync:** stale replicas are fixed when a read notices them (**read repair**) and by a background comparison (**anti-entropy**).

## Deep dives

### Consistency: choosing N, W and R

Each replica that must confirm a write (W) or answer a read (R) makes the operation slower and less likely to succeed during failures. When **W + R > N**, the replicas that confirmed the last write and the replicas asked by a read always overlap in at least one server, so a read sees the latest write.

| Setting (N = 3) | W | R | Behaviour |
|---|---|---|---|
| Fast writes | 1 | 3 | A write returns after one replica; reads must ask all three |
| Fast reads | 3 | 1 | Reads ask one replica; a write fails if any replica is down |
| Balanced | 2 | 2 | W + R = 4 > 3: reads see the latest write, and one replica can be down |
| Highly available | 1 | 1 | Fastest and most available; reads can return old data (eventual consistency) |

**Choice:** N = 3, W = 2, R = 2 by default, the configuration the Dynamo paper reports as common in production, and let callers lower W or R per request when speed matters more than freshness. Cassandra exposes the same choice as consistency levels such as `ONE` and `QUORUM`.

This is the CAP theorem in practice: when the network splits the replicas, the store either refuses requests that can't reach W or R replicas (consistency) or accepts them and reconciles later (availability). This design favours availability.

### Conflicting versions

With W = 2 and a network split, two clients can update the same cart on different replicas. Both writes succeed, and the replicas now disagree.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Last write wins | Each write carries a timestamp; the newest replaces the rest | Simple; one value always | Silently loses one of the updates; clocks on different servers drift |
| Vector clocks | Each version carries a list of (server, counter) pairs; if neither version's list covers the other's, they conflict | Detects real conflicts and never loses an update | The client must merge versions; the lists grow and must be trimmed |
| Conflict-free data types | Values that merge automatically, such as a set that only grows or a counter per replica | No client merging | Only for data that fits those types |

**Choice:** vector clocks, because losing an item from a shopping cart is worse than asking the client to merge. When a `get` returns two versions of a cart, the client takes the union of their items and writes it back; its vector clock then covers both, so the conflict is gone.

### Handling failures

**Detecting them.** With hundreds of servers, everyone pinging everyone is too much traffic. Instead each server keeps a heartbeat counter, increments it every second, and sends its list of counters to a few random servers (**gossip**). If a server's counter stops going up for longer than a timeout, everyone soon agrees it's down.

**Short failures.** If one of a key's three replicas is down, the write goes to the next healthy server on the ring instead, with a note (a **hint**) saying who it's really for. When the server comes back, the hint is handed back to it (**hinted handoff**). Counting these stand-ins towards W is called a **sloppy quorum**: writes keep succeeding through a failure, at the cost of a read possibly missing the latest write for a while.

**Long failures.** A replica that was down for hours, or lost its disk, must be compared with the others and repaired. Comparing every key is too slow, so each replica builds a **Merkle tree**: the keys are split into ranges, each range is hashed, and each parent node is the hash of its children. Two replicas compare the root hashes; if they match, the data matches. If not, they walk down only the branches whose hashes differ, and copy only the ranges that really changed.

**A whole data centre.** Placing each key's replicas in more than one data centre keeps the data readable and writable when one of them is lost.

### Inside one server: write and read paths

![A write goes to the commit log and the in-memory table, which is flushed to sorted files on disk; a read checks memory, then each file's Bloom filter, then the files](diagrams/kv-node-paths.drawio.svg)

Writes never update a file in place: they append, which keeps writes fast, and reads pay for it by checking several places.

- **Write:** append the change to the **commit log** on disk (so a crash loses nothing), then add it to the **memtable**, a sorted table in memory. When the memtable is full, it's written to disk as an immutable sorted file, an **SSTable**.
- **Read:** look in the memtable first. If the key isn't there, check each SSTable from newest to oldest, skipping any whose **Bloom filter** (a small structure that answers "definitely not here" or "maybe here") says the key is absent.
- **Compaction:** in the background, SSTables are merged, keeping only the newest version of each key and dropping deleted ones, so reads check fewer files.

This layout, a log-structured merge tree, is what Cassandra and Bigtable use. It favours write-heavy workloads; a B-tree, as in most relational databases, favours reads.

## Bottlenecks and trade-offs

- **What breaks first:** a hot key, which always lands on the same three replicas. Cache it in front of the store, or split it into several keys.
- **Large values:** a 5 MB value makes replication and repair slow. Keep large blobs in object storage and store only their location here.
- **Many versions:** under frequent conflicts, values and their vector clocks grow. Trim old clock entries and keep conflicting writes rare by routing a user's writes to one coordinator.
- **What to monitor:** read and write latency per consistency level, hints waiting to be handed back, repair traffic, and compaction backlog.
- **At ten times the scale:** more servers (the ring makes that routine), more virtual nodes, and repairs scheduled so they don't compete with live traffic.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Operations, value size, scale, how much consistency is needed. Estimate data, replicas and servers |
| 2. Propose a high-level design and get buy-in | 10 min | The ring, N replicas, any server as coordinator, W and R |
| 3. Deep dive | 25 min | Offer the consistency trade-off first (W + R > N, CAP), then conflicts and vector clocks, then failures (gossip, hinted handoff, Merkle trees), then the write and read paths |
| 4. Wrap up | 5 min | Hot keys, large values, monitoring, growing the cluster |

## Follow-up questions

1. How would you support a delete when a replica that missed it comes back with the old value?
2. Why not use one primary per key range, as a relational database does?
3. A client needs to read its own writes immediately. What can it do without making every read slower?
4. How does the store decide that a server is gone for good and its data must be rebuilt elsewhere?

<details>
<summary>Answers</summary>

1. Write a **tombstone** instead of removing the key: a marker that says "deleted" with its own version. When the old replica returns, repair sees the tombstone is newer and deletes its copy. Tombstones are dropped during compaction after a grace period longer than any expected outage.
2. A single primary per range gives simpler consistency, but the range can't accept writes while its primary fails over, which goes against the requirement to keep writing through failures. A leaderless design lets any W replicas take a write.
3. Use W + R > N for its own reads only (for example `QUORUM` for both), or route its reads to the coordinator that took its write. Other callers keep using fast, weaker reads.
4. Not from gossip alone, which only says a server is unreachable *now*. An operator or an automated policy marks it as removed after a longer time; only then does the ring change and its ranges get rebuilt from the other replicas. Until then, hinted handoff covers it.

</details>

## Self-check

1. With N = 3, why does W = 2, R = 2 guarantee a read sees the latest write, while W = 1, R = 1 doesn't?
2. What does a coordinator do, and why can any server play that role?
3. Two versions of a cart come back from a `get`. How did that happen, and what does the client do?
4. One replica is down for ten minutes. How do writes keep succeeding, and how does the replica catch up?
5. Why does a Merkle tree make repairing a replica cheap?
6. Why does a write on one server touch only memory and the end of a log file, and what does that cost reads?

<details>
<summary>Answers</summary>

1. With W = 2 and R = 2, the two replicas that confirmed the write and the two asked by the read must share at least one server among three, and that server has the latest write. With W = 1 and R = 1, the read may ask a replica the write hasn't reached yet.
2. It receives the client's request, finds the key's replicas on the ring, forwards the request to them, and answers once W (or R) reply. Every server has the ring and the membership list, so every server can do this; there's no special node to fail.
3. Two writes to the same cart reached different replicas without seeing each other, for example during a network split. Their vector clocks show neither came after the other. The client merges them (the union of the items) and writes the result back.
4. The write goes to the next healthy server with a hint naming the real owner, and that counts towards W (a sloppy quorum). When the replica returns, the hints are handed back to it.
5. Two replicas compare one root hash. If it matches, nothing needs to move. If it doesn't, they follow only the branches whose hashes differ down to the ranges that changed, so the data they compare and copy is proportional to the difference, not to the whole dataset.
6. Appending to the commit log and inserting into the memtable avoid random disk writes, so writes are fast. The cost is that a key's latest value can be in memory or in any of several SSTables, so a read may check several places; Bloom filters and compaction keep that number small.

</details>

## Related

- [Consistent hashing](consistent-hashing.md): how keys are spread over the servers and their replicas.
- [Data replication](../../backend/16-scaling-databases/data-replication.md): leaderless quorum replication next to primary and replica setups.
- [SQL vs NoSQL: when to use which](../../backend/17-nosql-databases/sql-vs-nosql.md): when a key-value store fits better than a relational database.
- [Unique ID generator](unique-id-generator.md): generating keys without asking a central database.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): sharding and replication, the two ideas this store is built on.
- [Web crawler](../03-case-studies/web-crawler.md): storing URL and content fingerprints.
- [Chat system](../03-case-studies/chat-system.md): a wide-column store holding message history, partitioned by conversation.
- [Search autocomplete](../03-case-studies/search-autocomplete.md): a trie flattened into one key per prefix.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 6: Design a key-value store.
- [Dynamo: Amazon's Highly Available Key-value Store (DeCandia et al., SOSP 2007)](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf): consistent hashing, sloppy quorum, hinted handoff, vector clocks, Merkle trees and gossip in one production system, and its common (N, R, W) of (3, 2, 2).
- [Dynamo (Apache Cassandra docs)](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html): virtual nodes, replication strategies, tunable consistency levels, gossip and hinted handoff in Cassandra.
- [Storage Engine (Apache Cassandra docs)](https://cassandra.apache.org/doc/latest/cassandra/architecture/storage-engine.html): commit log, memtables and SSTables.
- [Bigtable: A Distributed Storage System for Structured Data (Chang et al., OSDI 2006)](https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/): the memtable and SSTable storage design.
