---
title: Search autocomplete
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 13
status: draft
last_reviewed:
---

# Search autocomplete

> **TL;DR:** As the user types, the search box shows the five most popular queries that start with what they've typed. The answer is precomputed: a **trie** (prefix tree) built offline from query logs stores, at every prefix, its top five completions, so a lookup is one read from memory. The design splits into a **query service** that answers each keystroke in a few milliseconds from in-memory caches, and a **data gathering pipeline** that aggregates logs and rebuilds the trie on a schedule. The decision that matters most is that freshness is traded for speed: suggestions are rebuilt daily or weekly, not updated on every search.

## Requirements

**Functional**

- "Where must the typed text match?" Only at the start of a query: "be" suggests "best phones", not "maybe".
- "How many suggestions, ranked how?" Five, ordered by how often the query was searched.
- "Spell checking, or other languages?" No spell check. English only for now, lowercase letters and spaces.
- "How fresh must the suggestions be?" Updated daily is fine; breaking news showing up within minutes is a stretch goal.
- "Can we hide some queries?" Yes: offensive or dangerous suggestions must be removable quickly.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 25 million daily active users, 8 searches each per day |
| Latency | Suggestions appear within about 100 ms of a keystroke, so the server has a budget of a few tens of milliseconds |
| Availability | If suggestions fail, search still works: the box just shows nothing |
| Relevance | The top five match what people actually search for most |

**Out of scope:** personalised suggestions, spelling correction, and ranking signals other than frequency.

## Estimation

| Assumption | Value |
|---|---|
| Daily active users | 25 million |
| Searches per user per day | 8 |
| Suggestion requests per search, after the client waits for a pause in typing | 12 |
| Average query length | 25 characters, about 25 bytes |
| Share of each day's queries never seen before | 15% |

- **Requests:** 25 M × 8 × 12 = 2.4 B a day → 2.4 B ÷ 10⁵ = **24,000 requests per second**, about 50,000 at peak.
- **New data:** 200 M searches a day × 15% new × 25 bytes ≈ **750 MB of new query strings a day**, which is small; the raw logs, with time and user fields, are bigger, but they're processed in batches and then aged out.
- **Trie size:** keeping the 100 million most frequent queries, the trie and its cached top five per node fit in tens of gigabytes, which is held in memory across a handful of servers.

## API and data model

```http
GET /v1/suggest?q=be
→ 200 {"q": "be", "suggestions": ["best phones", "best laptops", "bet365", "beer near me", "bed frame"]}
Cache-Control: public, max-age=3600
```

| Table or key | Fields | Notes |
|---|---|---|
| Query log | query, timestamp | Appended by the search service; only a sample is kept |
| Aggregated counts | query, period, frequency | One row per query per day, built from the logs |
| Trie store | prefix → top five queries with their counts | The trie flattened into a key-value store: one key per prefix |
| Blocklist | query or pattern | Applied before suggestions are returned or built |

## High-level design

![Two flows: the query service answers keystrokes from an in-memory trie cache backed by a trie store, while the data gathering pipeline turns sampled query logs into daily counts, rebuilds the trie and loads it into the store](diagrams/search-autocomplete-architecture.drawio.svg)

The two halves never wait for each other: the query service reads the last trie that was built, and the pipeline builds the next one in the background.

**Query service**

1. The browser waits until the user pauses typing for about 100 ms, then requests suggestions for the current prefix. It caches each answer, so deleting a character and retyping it doesn't call the server again.
2. A load balancer sends the request to an API server, which reads the prefix's top five from the **trie cache**, an in-memory copy of the trie.
3. On a cache miss, the API server reads the **trie store** and fills the cache.
4. The blocklist is applied, and the five suggestions go back with a cache header, so the browser keeps them for an hour.

**Data gathering**

1. The search service logs each search (or a sample of them, such as 1 in 10, which is enough to rank popular queries).
2. A daily batch job counts each query's searches for the day.
3. A builder job creates a new trie from the counts, computes each prefix's top five, and writes it to the trie store.
4. The trie cache servers load the new version, and the old one is dropped.

## Deep dives

### The trie, and caching the top five at each node

![A trie of queries starting with b: each node stores the most searched complete queries below it, so the node for "be" already holds its top three](diagrams/search-autocomplete-trie.drawio.svg)

Each node already knows its answer; finding the node for the prefix is all a lookup has to do.

A trie stores strings by their characters: the root is the empty string, each child adds one character, and a node can mark the end of a complete query with its search count.

| Option | How a lookup works | Cost | Trade-off |
|---|---|---|---|
| Plain trie | Walk to the prefix's node (p steps), visit every query below it, sort by count, take five | Grows with the number of queries under the prefix: a one-letter prefix can have millions | Small, but far too slow for short prefixes |
| Trie with the top five cached at each node | Walk to the prefix's node and read its list | p steps, then a constant read | Every node stores five queries: much more memory |
| Prefix → top five in a hash table | Look the prefix up directly | One read | Needs every prefix as a key; the trie only exists while building |

**Choice:** cache the top five at every node and cap the prefix length (say 50 characters, since nobody needs suggestions for a 200-character query). Then serve it as a hash table from prefix to top five, which is what a key-value store and an in-memory cache are good at. The extra memory is worth it: speed matters on every keystroke, memory is paid once.

### Gathering the data

| Option | How it works | Good | Bad |
|---|---|---|---|
| Update the trie on every search | Each search adds one to its count and fixes the top five on its path | Always fresh | Tens of thousands of writes a second to the structure every read depends on; top-five lists change constantly |
| Rebuild in batches | Aggregate the logs daily, build a new trie, swap it in | Simple; reads never compete with writes | Suggestions are up to a day old |
| Batch plus a small real-time layer | The daily trie, plus a stream job counting the last hour for queries that are suddenly popular | Fresh for trending topics | Two systems to run and merge |

**Choice:** daily rebuilds. Popular queries change slowly, so a day-old ranking is nearly the same as a live one. Weighting recent days more than older ones keeps it current without real-time updates.

### Removing a suggestion fast

A harmful suggestion can't wait for tomorrow's rebuild. Add it to the blocklist, which the API servers check on every response, so it disappears within a minute. The next rebuild then drops it from the trie for good. Browser caches can still show it until their entry expires, which is one reason to keep `max-age` short.

### Splitting the trie across servers

When the trie no longer fits on one server, shard it by prefix.

| Option | How it works | Good | Bad |
|---|---|---|---|
| By first letter | 26 shards, "a" to "z" | Simple | Very uneven: far more queries start with "s" than with "x" |
| By prefix ranges sized from the data | A shard map built from last month's counts: "s" might get three shards (sa–sh, si–sm, sn–sz), while "u" to "z" share one | Even load | The map must be rebuilt when the distribution shifts |

**Choice:** prefix ranges sized from the data, with the shard map stored next to the trie so the API servers know where each prefix lives.

## Bottlenecks and trade-offs

- **What breaks first:** short prefixes. "a", "b" and "s" are requested on almost every search, so their keys are the hottest; they're tiny, so cache them on every API server.
- **What fails:** a trie cache server. Its shard is read from the trie store until it reloads, which is slower but still well under the latency budget.
- **A bad build:** a bug in the pipeline can produce an empty or wrong trie. Check each new build (size, a sample of known prefixes) before swapping it in, and keep the previous version to roll back to.
- **What to monitor:** suggestion latency, cache hit rate, how often users pick a suggestion, the age of the current trie.
- **At ten times the scale:** more cache servers and shards; more browser and CDN caching for the shortest prefixes; per-country tries served close to their users.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Prefix only, how many suggestions, ranking, languages, freshness. Estimate requests per second |
| 2. Propose a high-level design and get buy-in | 10 min | The two halves: query service and data gathering; the trie |
| 3. Deep dive | 25 min | Offer the trie with cached top five first (and the hash table it becomes), then gathering and rebuilding, then removing suggestions and sharding |
| 4. Wrap up | 5 min | Hot short prefixes, bad builds, trending queries, other languages |

## Follow-up questions

1. How would you show trending queries within minutes of a news event?
2. How do you support other languages, and different top queries per country?
3. How would you personalise suggestions for each user?
4. Why does the client wait for a pause instead of asking on every keystroke?

<details>
<summary>Answers</summary>

1. Add a streaming layer: send searches through an event stream, count queries over the last hour with a stream processor, and keep a small "trending" top list per prefix in memory. Merge it with the daily trie at query time, giving recent spikes a boost.
2. Store Unicode characters in the trie instead of only a to z, and build a separate trie per language or country from that country's logs. Serve each country's trie from servers or a CDN close to it.
3. Keep the global top five as the base, and mix in the user's own recent searches that match the prefix, fetched from a small per-user store. The global trie stays shared and cached; only the small personal part is per user.
4. People type several characters a second. Waiting for a short pause skips requests for prefixes the user has already typed past, which cuts the load several times without the user noticing.

</details>

## Self-check

1. Why is the top five stored at every trie node instead of computed when asked?
2. Why are suggestions rebuilt in batches instead of updated on every search?
3. A suggestion turns out to be offensive. How do you remove it within minutes, and why isn't changing the trie enough on its own?
4. Why is sharding by first letter a poor choice, and what's better?
5. Which part of the system can fail without users noticing much, and why?

<details>
<summary>Answers</summary>

1. Computing it means visiting every query below the prefix's node and sorting them, which for a short prefix can be millions of queries on every keystroke. Storing it makes each lookup a walk to the node (or one hash lookup) and a read.
2. Updating on every search means a constant stream of writes to the structure every read depends on, and top-five lists that change all the time. Popular queries change slowly, so a daily rebuild is nearly as good and keeps reads and writes apart.
3. Add it to a blocklist the API servers check on every response; it's gone as soon as the servers see the list. Changing the trie waits for a rebuild, and browsers may still have the old answer cached until it expires.
4. Queries don't start evenly with each letter, so some shards get far more data and traffic than others. Split by prefix ranges sized from real counts, so each shard gets a similar share.
5. The data gathering pipeline: if it stops, the query service keeps serving the last trie, and suggestions just get a little older. Even the query service failing only removes suggestions; search itself still works.

</details>

## Related

- [Key-value store](../02-building-blocks/key-value-store.md): the store holding the flattened trie, one key per prefix.
- [Consistent hashing](../02-building-blocks/consistent-hashing.md): another way to spread keys over servers, compared with the prefix ranges used here.
- [Caching basics](../../backend/04-caching/caching-basics.md): the trie cache in front of the trie store.
- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): carrying search logs to a streaming job for trending queries.
- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): working out requests per second from users and keystrokes.
- [Web crawler](web-crawler.md): another design built around an offline pipeline feeding an online service.
- [Tries](../../dsa/09-tries/tries.md): how a trie stores words and answers prefix questions, with code in Python and TypeScript.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 13: Design a search autocomplete system.
- [Suggester examples (Elasticsearch docs)](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-suggesters.html): the completion suggester, a ready-made prefix suggestion feature.
- [RFC 9111: HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111) and [Cache-Control (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control): letting browsers keep suggestion responses.
- [Introduction (Apache Kafka docs)](https://kafka.apache.org/intro): event streaming for carrying search logs.
- [Structured Streaming Programming Guide (Apache Spark docs)](https://spark.apache.org/docs/latest/streaming/index.html): counting queries over sliding time windows for trending suggestions.
