---
title: Consistent hashing
track: system-design
section: 02-building-blocks
group: Building block
source: System Design Interview, vol. 1, chapter 5
status: draft
last_reviewed:
---

# Consistent hashing

> **TL;DR:** Consistent hashing decides which server owns each key so that adding or removing a server moves only a small share of the keys, about 1/N of them, instead of almost all. Servers and keys are hashed onto the same circle (the **ring**), and each key belongs to the first server found going clockwise from it. Each server is placed on the ring many times as **virtual nodes**, which spreads the load evenly and lets a bigger server take a bigger share.

## Requirements

**Functional**

- "What are we spreading?" Keys (cache entries, user records, counters) across a cluster of servers.
- "Do servers come and go?" Yes: servers are added as traffic grows, removed to save money, and fail without warning.
- "Who decides where a key lives?" Every client or proxy must reach the same answer on its own, without asking a central server for each key.
- "Are the servers the same size?" Not always: newer machines have more memory.

**Non-functional**

| Need | Target |
|---|---|
| Movement | Adding or removing one server moves about 1/N of the keys, not most of them |
| Balance | Each server holds close to its fair share of keys and traffic |
| Lookup | A key's server is found in memory, in microseconds |
| Agreement | All clients use the same server list, and see a change within seconds |

**Out of scope:** what happens to the data itself on a move (copying, replicas): that belongs to the system using the ring, such as the [key-value store](key-value-store.md).

## Estimation

Take a cache cluster of 20 servers holding 500 million keys.

**With `hash(key) % N`** a key stays on its server after going from 20 to 21 servers only when `hash % 20` equals `hash % 21`, which happens for about 1 key in 21. So about **95% of the keys move**: 475 million cache misses at once, which all fall through to the database.

**With consistent hashing** only the keys the new server takes over move: about 1/21, **under 5%**, or 24 million keys.

**The ring itself is tiny.** 20 servers × 200 virtual nodes = 4,000 points on the ring. Kept as a sorted array of 8-byte hashes with a server ID, that's tens of kilobytes, and finding a key's server is a binary search of about 12 steps.

## API and data model

The ring is a library inside each client or proxy, not a network service:

```python
ring = Ring(servers=["cache-1", "cache-2", "cache-3"], vnodes=200)
ring.server_for("user:42")      # → "cache-2"
ring.add("cache-4")             # takes over about 1/4 of the keys
ring.remove("cache-2")          # its keys go to the next servers clockwise
```

| Data | Shape |
|---|---|
| Ring | A sorted array of `(hash of "cache-2#17", "cache-2")`: one entry per virtual node |
| Server list | Stored in a coordination service (such as ZooKeeper or etcd) or in configuration; every client builds the same ring from it |

## High-level design

![Servers and keys hashed onto one ring; each key goes clockwise to the first server. Adding server S4 moves only the keys between S3 and S4](diagrams/hash-ring.drawio.svg)

When S4 joins, it takes over only the arc between S3 and itself; every other key stays on its server.

1. **Pick a hash function** that spreads values evenly, such as MurmurHash or the first 8 bytes of MD5. It doesn't need to be secure, only fast and uniform.
2. **Place the servers:** hash each server's name (plus a number for each virtual node) to a point on a circle of 2⁶⁴ positions.
3. **Find a key's server:** hash the key, then walk clockwise to the next server point. In code that's a binary search for the first point greater than the key's hash, wrapping around to the start.
4. **Add a server:** its points take over the arcs just before them. Only keys on those arcs move, each from the server that owned the arc before.
5. **Remove a server:** each of its arcs goes to the next server clockwise. Nothing else moves.

## Deep dives

### Uneven load: virtual nodes

With one point per server, the arcs are random lengths. One server can own a third of the ring and another a tenth, and removing a server hands its whole arc to a single neighbour, which can overload it.

| Option | How it works | Good | Bad |
|---|---|---|---|
| One point per server | Each server hashed once | Simplest | Uneven arcs; a removed server's load lands on one neighbour |
| Virtual nodes | Each server hashed 100 to 200 times (`cache-2#0`, `cache-2#1`…) | Arcs average out; a removed server's load spreads over many servers | A bigger ring in memory (still kilobytes) |
| Weighted virtual nodes | A server with twice the memory gets twice the virtual nodes | Mixed hardware shares load fairly | The weights must be kept up to date |

**Choice:** virtual nodes, weighted by capacity. As a rough guide, the spread between servers shrinks with the square root of the number of virtual nodes: about 10% with 100 per server, about 5% with 400. Dynamo and Cassandra both place each server on the ring many times for this reason.

### Who knows the ring

Every client must use the same server list, or two clients will send the same key to different servers.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Static configuration | The list ships with the clients' config | Simple | Every change needs a config rollout; a dead server stays listed |
| Coordination service | Servers register in ZooKeeper or etcd; clients watch the list | Changes reach everyone in seconds | One more system to run |
| Gossip | Servers tell each other who's alive, and clients ask any server | No central service | Views can differ for a short time |
| A proxy layer | Clients talk to a proxy that owns the ring | Clients stay simple | An extra hop and more servers to run |

**Choice:** a coordination service for a cache cluster; gossip for a storage cluster that already runs it for failure detection, as the [key-value store](key-value-store.md) does.

### Moving the data

When a server joins, the keys on its new arcs belong to it, but their data still sits on the old owners.

- **For a cache,** do nothing: the first read of each moved key misses and refills it from the database. Add servers at quiet times, and one at a time, so the misses are spread out.
- **For storage,** the new server must copy its arcs from the old owners before it starts serving them, and both answer for the range until the copy is done. With replicas, a key's copies live on the next few servers clockwise, so a join or leave touches those servers too.

### Other schemes

| Scheme | How it works | When it fits |
|---|---|---|
| Ring with virtual nodes | As above | The common default; supports weights and removing any server |
| Rendezvous (highest random weight) hashing | Score every server with `hash(key, server)` and pick the highest | Small clusters: lookups cost O(N), but no ring to keep |
| Jump consistent hash | A short loop maps a key straight to a bucket number from 0 to N−1 | Buckets numbered 0 to N−1 that only grow or shrink at the end, such as shards; almost no memory |
| Fixed slots | Hash into a fixed number of slots (Redis Cluster uses 16,384) and assign slots to servers | When you want to move ranges by hand and see exactly what lives where |

## Bottlenecks and trade-offs

- **Hot keys:** consistent hashing spreads *keys* evenly, not *traffic*. One celebrity's key still lives on one server. Replicate that key to several servers, or cache it in each client's memory.
- **Different views of the ring:** during a change, two clients can disagree for a few seconds and read or write a key on different servers. For a cache this costs a few misses; for storage, writes must be checked against the current owner.
- **Cascading failures:** when a server dies, its load spreads to its neighbours. With virtual nodes it spreads over many servers, but the cluster still needs spare capacity for it.
- **At ten times the scale:** more virtual nodes keep the balance; the bigger problem becomes moving data quickly enough when servers join.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | What is being spread, how often servers change, whether the servers are the same size. Show why `hash % N` moves 95% of the keys |
| 2. Propose a high-level design and get buy-in | 10 min | The ring, the clockwise lookup, adding and removing a server |
| 3. Deep dive | 20 min | Offer virtual nodes first (uneven arcs, weights), then who knows the ring, then moving the data |
| 4. Wrap up | 5 min | Hot keys, failures spreading to neighbours, other schemes such as jump hash |

## Follow-up questions

1. How would you store three replicas of each key on the ring?
2. A new server has twice the memory of the others. How do you give it twice the keys?
3. Why not just use `hash % N` and accept the moves when servers change?
4. How is a hot key different from an unbalanced ring, and why don't virtual nodes fix it?

<details>
<summary>Answers</summary>

1. Walk clockwise from the key and take the first three *distinct physical* servers, skipping virtual nodes that belong to a server already chosen. To survive the loss of a rack or a data centre, also skip servers in a location already used.
2. Give it twice as many virtual nodes. It then owns about twice as many arcs, so about twice the keys and traffic.
3. Because a change in N moves almost every key. For a cache that means a burst of misses that can overload the database; for storage it means copying almost all the data every time a server joins or fails.
4. An unbalanced ring gives one server more *keys*; virtual nodes even that out. A hot key is a single key with far more *traffic* than others, and it always lives on one server however the ring is arranged. It needs replication or client-side caching.

</details>

## Self-check

1. A cluster grows from 10 to 11 servers. Roughly what share of the keys move with `hash % N`, and with consistent hashing?
2. Walk through finding the server for a key on the ring, step by step.
3. Server S2 fails. Which keys move, and where do they go, with and without virtual nodes?
4. Why do all clients need the same server list, and what goes wrong for a short time when they don't?
5. For a cache, what happens to the data of keys that move to a new server? Why is that acceptable for a cache but not for a database?

<details>
<summary>Answers</summary>

1. With `hash % N`, a key stays only if `hash % 10` equals `hash % 11`, about 1 in 11, so about 90% move. With consistent hashing, only the new server's share moves: about 1/11, or 9%.
2. Hash the key to a point on the ring. Binary-search the sorted list of server points for the first point greater than the key's hash; if there is none, wrap around to the first point. The server that owns that point owns the key.
3. Only S2's keys move. Without virtual nodes, all of them go to the one server clockwise after S2, which can double its load. With virtual nodes, S2 had many small arcs, and each goes to a different next server, so the load spreads over most of the cluster.
4. Each client computes a key's server on its own. If two clients have different lists, they send the same key to different servers: a cache misses or holds two copies, and storage can write to the wrong server.
5. Nothing is copied: the new server misses on those keys and the next read loads them from the database. A cache can lose data because the database still has it. A database is the source of truth, so its data must be copied to the new owner before that owner serves the keys.

</details>

## Related

- [Key-value store](key-value-store.md): partitions and replicates its data on a ring.
- [Rate limiter](rate-limiter.md): spreads its counter keys over the shards of the counter store.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): sharding, where keeping moves small matters most.
- [Caching basics](../../backend/04-caching/caching-basics.md): what the misses after a move do to the database.
- [Hash maps and sets](../../dsa/02-arrays-and-hashing/hash-maps-and-sets.md): hashing a key to a bucket inside one machine.
- [URL shortener](../03-case-studies/url-shortener.md): spreading links over database shards and cache nodes.
- [Web crawler](../03-case-studies/web-crawler.md): assigning hosts to downloader servers.
- [News feed](../03-case-studies/news-feed.md): spreading feeds over cache servers.
- [Search autocomplete](../03-case-studies/search-autocomplete.md): sharding by prefix ranges sized from real counts instead of hashing.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 5: Design consistent hashing.
- [Dynamo: Amazon's Highly Available Key-value Store (DeCandia et al., SOSP 2007)](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf): partitioning with consistent hashing and virtual nodes, and replicas on the next nodes of the ring.
- [Dynamo (Apache Cassandra docs)](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html): how Cassandra places nodes on the ring with many tokens per node (vnodes).
- [A Fast, Minimal Memory, Consistent Hash Algorithm (Lamping and Veach, 2014)](https://arxiv.org/abs/1406.2294): jump consistent hash.
