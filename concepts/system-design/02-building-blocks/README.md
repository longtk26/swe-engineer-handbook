---
title: 02 Building blocks
track: system-design
---

# 02 Building blocks

Four small systems that larger designs reuse: a rate limiter to protect an API, consistent hashing to spread data over changing servers, a distributed key-value store, and a generator of unique IDs. Each one is a complete design you could be asked for on its own, and each one comes back as a part inside the case studies that follow.

![The four building blocks, and the case studies that reuse them: the ID generator in the URL shortener, chat and news feed; the rate limiter in the URL shortener and notifications; the key-value store, built on consistent hashing, in chat](diagrams/building-blocks-map.drawio.svg)

Learn the building blocks once, and the case studies can say "a Snowflake-style ID" or "consistent hashing over the cache" in one sentence and spend their time on what's new.

## Concepts

Read in this order: consistent hashing first, because the key-value store and the rate limiter's counter store are built on it; then the key-value store; then the rate limiter and the ID generator, in either order.

### Building blocks

| Concept | Status | In one line |
|---|---|---|
| [Rate limiter](rate-limiter.md) | 📝 draft | Where a limiter runs, shared counters without races, rules, several regions, and failing open |
| [Consistent hashing](consistent-hashing.md) | 📝 draft | The hash ring, virtual nodes, and why adding a server moves only a small share of the keys |
| [Key-value store](key-value-store.md) | 📝 draft | Partitioning, replication, quorums, conflicting versions, failure handling and the write and read paths |
| [Unique ID generator](unique-id-generator.md) | 📝 draft | Comparing auto-increment, ticket servers, UUIDs and Snowflake-style 64-bit IDs |

### Covered in the Backend track

| Concept | In one line |
|---|---|
| [Throttling and rate limiting](../../backend/18-building-for-scale/throttling-and-rate-limiting.md) | The rate-limiting algorithms, atomic Redis scripts and response headers |
| The CAP theorem (Backend 16, not written yet) | Choosing between consistency and availability when the network splits |

## Before this section

- [01 Foundations](../01-foundations/): scaling a system step by step, estimation, and the interview framework every design page follows.

## After this section

- [03 Case studies](../03-case-studies/): eight full designs, from a URL shortener to file storage with sync.
