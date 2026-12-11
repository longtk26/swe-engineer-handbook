---
title: 03 Case studies
track: system-design
---

# 03 Case studies

Eight complete designs, the kind an interviewer opens with "Let's design…". Each one follows the same four steps: agree on the scope, sketch a high-level design that works end to end, go deep on the one or two hard parts, then wrap up with bottlenecks and what changes at ten times the scale. The parts are the ones you already know: load balancers, caches, queues, databases, a CDN, and the building blocks from the section before.

![The eight case studies in four groups: look up fast (URL shortener, search autocomplete), pipelines of work (web crawler, notification system, video streaming), fan out to many people (news feed, chat system), and sync across devices (file storage and sync)](diagrams/case-studies-map.drawio.svg)

What a design is mostly about tells you where its deep dive will be: a lookup design lives or dies by its cache, a pipeline by its queues and retries, a fanout design by who does the work when one event reaches many people, and a sync design by how devices agree on the latest state.

## Concepts

Read in this order. The first designs are smaller and teach the moves the later ones reuse: short codes and caching in the URL shortener, queues and politeness in the crawler, retries in notifications. The news feed and chat build on them, and the last two put everything together with very large files.

### Case studies

| Concept | Status | In one line |
|---|---|---|
| [URL shortener](url-shortener.md) | 📝 draft | Short codes from a counter or a hash, 301 vs 302 redirects, and a cache for links that never change |
| [Web crawler](web-crawler.md) | 📝 draft | The URL frontier, politeness per host, priority, robots.txt, duplicate pages and crawler traps |
| [Notification system](notification-system.md) | 📝 draft | Push, SMS and email through providers, a queue per channel, retries, deduplication and user settings |
| [News feed](news-feed.md) | 📝 draft | Publishing and reading a feed, fanout on write vs on read, and accounts with millions of followers |
| [Chat system](chat-system.md) | 📝 draft | WebSocket chat servers, message IDs and order, group chat, sync across devices and online presence |
| [Search autocomplete](search-autocomplete.md) | 📝 draft | A trie with the top suggestions cached at every prefix, built offline from query logs, and sharding |
| [Video streaming platform](video-streaming.md) | 📝 draft | Resumable uploads, a transcoding pipeline, adaptive streaming over a CDN, and keeping costs down |
| [File storage and sync](file-storage-sync.md) | 📝 draft | Blocks and delta sync, a strongly consistent metadata database, conflicts and change notifications |

### Covered in the Backend track

| Concept | In one line |
|---|---|
| Real-time data (Backend 15, not written yet) | Polling, server-sent events and WebSockets |
| Search engines (Backend 14, not written yet) | Inverted indexes and full-text search with Elasticsearch and Solr |

## Before this section

- [01 Foundations](../01-foundations/): scaling step by step, estimation, and the four-step framework.
- [02 Building blocks](../02-building-blocks/): the rate limiter, consistent hashing, the key-value store and the unique ID generator that these designs reuse.

## After this section

- Practise each design out loud against a clock: 45 minutes, four steps, with a drawing.
- Then try prompts the book doesn't cover (a payment system, a ride-hailing service, a job scheduler) to check that the method carries over.
