---
title: System Design track
track: system-design
---

# System Design track

How to design a large system from a vague prompt: grow it from one server, size it with rough numbers, pick between options and say why, and present the result in a 45-minute interview.

The order follows *System Design Interview – An Insider's Guide* (Alex Xu, volume 1): the foundations first (chapters 1–3), then the building blocks later designs reuse (chapters 4–7), then full case studies (chapters 8–15). Read the sections in order the first time. Building blocks and case studies are **design pages**: each one follows the four steps of an interview (scope, high-level design, deep dive, wrap-up), so reading one rehearses the interview. The parts these designs are made of, such as caches, replication and message brokers, are explained in the [Backend](../backend/) track; design pages say how a part is used and link there for how it works.

**Progress:** 0 approved · 15 draft · 0 needs-rewrite · 0 not-started (15 pages)

Status legend: ⬜ not-started · 📝 draft · 🔁 needs-rewrite · ✅ approved · ↪ covered on a page in another section or track. The **Covers** column lists the topics a page includes.

## Sections

| # | Section | Pages | What it's about |
|---|---|---|---|
| 01 | [Foundations](01-foundations/) | 3 | Scaling from one server to millions of users, back-of-the-envelope estimation, and a framework for the interview |
| 02 | [Building blocks](02-building-blocks/) | 4 | A rate limiter, consistent hashing, a key-value store and a unique ID generator |
| 03 | [Case studies](03-case-studies/) | 8 | Eight full designs, from a URL shortener to file storage with sync |

## Concepts by section

### 01 Foundations

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Scaling from one server to millions of users](01-foundations/scaling-from-one-server-to-millions-of-users.md) | Foundations | Single server, load balancer, database replication, cache, CDN, stateless web tier, multiple data centres, message queue, logging and metrics, sharding | 📝 draft |
| [Back-of-the-envelope estimation](01-foundations/back-of-the-envelope-estimation.md) | Foundations | Powers of two, latency numbers, availability nines, QPS, storage, bandwidth | 📝 draft |
| [A framework for system design interviews](01-foundations/a-framework-for-system-design-interviews.md) | Foundations | The four steps and their time budget, what the interviewer looks for, red flags | 📝 draft |
| Caching | Foundations | Cache-aside, eviction, invalidation | ↪ Backend 04 Caching basics |
| Data replication | Foundations | Leader and followers, replication lag, failover | ↪ Backend 16 Data replication |
| Sharding | Foundations | Shard keys, resharding, hot keys | ↪ Backend 16 Sharding |
| Message queues | Foundations | Queues, event streams, decoupling producers and consumers | ↪ Backend 12 Message brokers: queues and event streams |

### 02 Building blocks

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Rate limiter](02-building-blocks/rate-limiter.md) | Building block | Where the limiter runs, rules, counters in a shared store, race conditions, response headers, many data centres | 📝 draft |
| [Consistent hashing](02-building-blocks/consistent-hashing.md) | Building block | Rehashing problem, hash ring, virtual nodes, adding and removing servers | 📝 draft |
| [Key-value store](02-building-blocks/key-value-store.md) | Building block | Partitioning, replication, quorum reads and writes, vector clocks, failure detection, hinted handoff, anti-entropy | 📝 draft |
| [Unique ID generator](02-building-blocks/unique-id-generator.md) | Building block | Auto-increment across servers, UUIDs, ticket server, Snowflake-style IDs, clock skew | 📝 draft |
| Rate-limiting algorithms | Building block | Token bucket, leaky bucket, fixed and sliding windows | ↪ Backend 18 Throttling and rate limiting |
| The CAP theorem | Building block | Consistency, availability, partition tolerance | ↪ Backend 16 The CAP theorem |

### 03 Case studies

| Concept | Group | Covers | Status |
|---|---|---|---|
| [URL shortener](03-case-studies/url-shortener.md) | Case study | Hash plus collision check, base-62 IDs, 301 vs 302 redirects, caching hot links | 📝 draft |
| [Web crawler](03-case-studies/web-crawler.md) | Case study | URL frontier, politeness, priority, robots.txt, duplicate content, crawler traps | 📝 draft |
| [Notification system](03-case-studies/notification-system.md) | Case study | Push, SMS and email providers, a queue per channel, retries, deduplication, templates, user settings | 📝 draft |
| [News feed](03-case-studies/news-feed.md) | Case study | Publishing and reading a feed, fanout on write vs on read, celebrity accounts, feed cache | 📝 draft |
| [Chat system](03-case-studies/chat-system.md) | Case study | One-to-one and group chat, stateful chat servers, message IDs, sync across devices, online presence | 📝 draft |
| [Search autocomplete](03-case-studies/search-autocomplete.md) | Case study | Trie with cached top suggestions, collecting query data, updating the trie, sharding | 📝 draft |
| [Video streaming platform](03-case-studies/video-streaming.md) | Case study | Upload, transcoding pipeline, CDN, streaming protocols, cost, errors | 📝 draft |
| [File storage and sync](03-case-studies/file-storage-sync.md) | Case study | Block storage, delta sync, metadata database, conflicts, change notifications, file revisions | 📝 draft |
| Real-time data | Case study | Polling, server-sent events, WebSockets | ↪ Backend 15 Real-time data: polling, server-sent events and WebSockets |
| Search engines | Case study | Inverted index, full-text search | ↪ Backend 14 Search engines: Elasticsearch and Solr |

## Notes

- **One home per topic.** Rows marked ↪ are parts the Backend track explains in depth. The rate limiter is split on purpose: the Backend page explains the algorithms, and the design page covers running a limiter across many servers.
- Section folders are created when a section is written.
