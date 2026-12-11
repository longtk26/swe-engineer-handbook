---
title: Web crawler
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 9
status: draft
last_reviewed:
---

# Web crawler

> **TL;DR:** A web crawler starts from seed URLs, downloads each page, extracts its links and queues the new ones, again and again. Its core is the **URL frontier**, a set of queues that decides what to fetch next: by priority (important pages first) and by politeness (one host at a time, with a pause between requests). Around the frontier sit downloaders spread over many servers, DNS and robots.txt caches, and two duplicate checks ("URL seen?" and "content seen?"). The decision that matters most is making the frontier polite and prioritised at the same time, because a crawler that hammers small sites gets blocked, and one that crawls in random order wastes its budget on junk.

## Requirements

**Functional**

- "What is the crawl for?" Indexing for a search engine.
- "Which content?" HTML pages only. Images, PDFs and video are a later extension.
- "How much?" 2 billion pages a month.
- "New and changed pages?" Yes: recrawl pages, more often for those that change often.
- "Keep the pages?" Yes, for three years, for the indexer and for reprocessing.
- "Duplicates?" Pages with the same or nearly the same content are stored once.

**Non-functional**

| Need | Target |
|---|---|
| Throughput | 2 billion pages a month, steadily |
| Politeness | Never overload a site: at most about one request per second per host, and obey robots.txt |
| Robustness | Survive bad HTML, slow or hostile servers, crawler traps and crashed workers |
| Extensibility | New content types can be added as modules without redesigning the crawler |

**Out of scope:** indexing and ranking themselves, pages behind logins, and running JavaScript to render pages.

## Estimation

| Assumption | Value |
|---|---|
| Pages a month | 2 billion |
| Seconds in a month | about 2.5 × 10⁶ |
| Average HTML page | 100 KB |
| Compression of stored HTML (rule of thumb) | about 5 times |
| Distinct URLs discovered over time | 50 billion |

- **Pages per second:** 2 B ÷ 2.5 × 10⁶ = **800**, about 1,600 at peak.
- **Bandwidth:** 800 × 100 KB = 80 MB/s, about **640 Mbps** of downloads on average.
- **Storage:** 2 B × 100 KB = 200 TB a month, 7.2 PB over three years, or about **1.5 PB** compressed.
- **Politeness:** at one request per second per host, 800 pages a second needs at least 800 different hosts being fetched at any moment. The frontier must keep thousands of hosts in play.
- **"URL seen?" set:** 50 billion 8-byte fingerprints are 400 GB, too much for one machine's memory. A Bloom filter with 1% false positives needs about 10 bits per URL: 50 B × 10 bits ≈ **60 GB**, which fits on a few servers.

## API and data model

A crawler has no public API. Its parts talk through the frontier and a few stores:

| Data | Where | Shape |
|---|---|---|
| URL frontier | Queues, mostly on disk with in-memory buffers, sharded by host | URL, priority, earliest time it may be fetched |
| URL seen | Bloom filter in memory, plus a sharded key-value store of URL fingerprints | 8-byte hash of the normalised URL |
| Content seen | Key-value store | Page checksum and simhash → URL of the first copy |
| Page store | Object storage | Compressed HTML, keyed by URL and crawl time, with response headers |
| Host table | Key-value store | Robots.txt rules and when they were fetched, crawl delay, last fetch time, how often pages change |

## High-level design

![Seed URLs fill the frontier; downloaders fetch pages using DNS and robots.txt caches; the parser checks for duplicate content and stores new pages; the link extractor filters links and sends unseen ones back to the frontier](diagrams/web-crawler-architecture.drawio.svg)

The crawl is a loop: every stored page feeds new URLs back into the frontier, and the two "seen?" checks are what keep the loop from repeating work forever.

1. **Seed URLs** go into the frontier: popular sites from each country and topic, so the crawl spreads across the web quickly.
2. **Downloaders** ask the frontier for the next URLs they may fetch. Each resolves the host through a DNS cache and checks the host's robots.txt rules from a cache before fetching.
3. The **parser** checks that the page is valid HTML within a size limit.
4. **Content seen?** compares the page's fingerprint with pages already stored. A duplicate is dropped; a new page goes to the page store.
5. The **link extractor** pulls out the links and turns relative ones into full URLs.
6. The **URL filter** drops what the crawler doesn't want: other content types, blocked sites, suspiciously long or deep URLs.
7. **URL seen?** checks each remaining URL against the set of known URLs. New ones are added to the set and to the frontier.

## Deep dives

### The URL frontier: priority and politeness

The web is a graph, and the crawl walks it breadth first: pages close to the seeds first. Plain breadth-first order has two problems. Most links on a page point to the same site, so the next thousand URLs in a plain queue would hit one host at once. And it treats a news homepage and a forgotten forum thread alike.

![Front queues hold URLs by priority; a selector moves them into back queues, one per host; each worker takes from one back queue and waits between requests to the same host](diagrams/web-crawler-frontier.drawio.svg)

The front half decides *what* is worth fetching; the back half decides *when* each host may be fetched again.

- **Front queues (priority):** a prioritiser scores each URL (how important the site is, how often the page changes, how many pages link to it) and puts it in one of several queues by score. A selector takes from high-priority queues more often, but not only from them, so low-priority pages still get crawled.
- **Back queues (politeness):** each back queue holds URLs for one host. A table maps hosts to queues. A worker takes a URL from a queue, fetches it, and the queue isn't served again until the host's delay has passed.
- **Freshness:** pages are recrawled on a schedule learned from their history. A page that changed on each of the last five visits is revisited sooner; one that never changed waits longer.
- **Storage:** the frontier holds billions of URLs, far more than memory. It lives on disk, with small in-memory buffers at the head and tail of each queue so the downloaders rarely wait on the disk.

### Downloading at scale

| Concern | What to do |
|---|---|
| Robots.txt | Fetch it per host before any page, cache it (RFC 9309 says not for more than 24 hours), and obey its `Disallow` rules. If it returns a 4xx code, the crawler may fetch anything; if it's unreachable with a 5xx code, assume everything is disallowed |
| DNS | Lookups take tens of milliseconds and many resolvers are slow under load; keep a DNS cache in the crawler and refresh it in the background |
| Slow servers | Short connect and read timeouts, and a maximum page size; skip and retry later rather than tying up a worker |
| Spreading the work | Assign hosts to downloader servers with [consistent hashing](../02-building-blocks/consistent-hashing.md), so each host's queue and politeness timer live on one server, and adding a server moves only some hosts |
| Locality | Run downloaders in several regions and send each host to the nearest one; fetching from a nearby region is faster |

### Duplicate URLs and duplicate content

- **URL seen?** Normalise first (lowercase the host, drop fragments and default ports, sort query parameters), then hash. Check a Bloom filter in memory: "no" is certain, so the URL is new; "maybe" is confirmed against the fingerprint store. A false positive only means skipping one page, which is acceptable.
- **Content seen?** A checksum catches exact copies. Many copies differ only in an ad or a date, so search engines also compare **simhash** fingerprints: similar pages get fingerprints that differ in only a few bits, which finds near duplicates without comparing pages word by word.

### Problem content

| Problem | Example | Defence |
|---|---|---|
| Crawler traps | A calendar with a "next month" link forever, or `/a/b/a/b/a/b/…` | Limit URL length and path depth, cap the pages taken from one host per crawl, and flag hosts whose new URLs never stop |
| Spam and low-value pages | Link farms, auto-generated pages | Lower their priority; drop hosts with mostly duplicate content |
| Hostile or broken servers | Endless responses, very slow bytes, malformed HTML | Size limits, timeouts and a forgiving parser that never crashes the worker |

### Robustness and extensibility

- **Crash recovery:** workers are stateless. The frontier and the seen sets are persisted, and a URL taken by a worker is only removed when its result is stored, so a crash means the URL is fetched again, not lost.
- **Extensibility:** the parser and filters are a chain of modules. Supporting PDFs means adding a PDF downloader and parser; a module that checks for copyright infringement or collects pages for a web archive plugs into the same chain.

## Bottlenecks and trade-offs

- **What breaks first:** the frontier's disk and the "URL seen?" lookups, since every page produces dozens of links. Batch the lookups and keep the Bloom filter in memory.
- **Slow hosts:** a few huge, slow sites can fill a downloader's slots. Per-host timeouts and a cap on time spent per host keep them from starving the rest.
- **Politeness vs throughput:** throughput comes from fetching many hosts in parallel, never from fetching one host faster.
- **What to monitor:** pages per second, fetch errors by type, robots.txt rejections, duplicate rate, frontier size and age of its oldest URLs, and per-host request rates.
- **At ten times the scale:** more downloaders and frontier shards. The hard part becomes freshness: deciding which of billions of known pages to revisit with a limited budget.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Purpose, content types, pages a month, recrawls, storage period, duplicates. Estimate pages per second and storage |
| 2. Propose a high-level design and get buy-in | 10 min | The loop: seeds, frontier, downloader, parser, content seen, link extractor, URL filter, URL seen |
| 3. Deep dive | 25 min | Offer the frontier first (priority and politeness), then robots.txt and DNS, then duplicate detection, then traps |
| 4. Wrap up | 5 min | Crash recovery, monitoring, freshness at larger scale, new content types |

## Follow-up questions

1. How would you crawl pages that only show their content after running JavaScript?
2. A site asks you to crawl it less. How do you honour that?
3. How would you find out which pages to recrawl first after a big news event?
4. Why not use depth-first search?

<details>
<summary>Answers</summary>

1. Add a rendering stage: a pool of headless browsers that load the page, run its scripts and hand the resulting HTML to the parser. It is much more expensive per page, so use it only for hosts that need it.
2. Read a `Crawl-delay` or rate preference where the site publishes one, and keep a per-host delay in the host table that operators can raise. The back queue for that host then waits longer between requests.
3. Raise the priority of pages linked from fresh pages on fast-changing sites (news homepages, feeds), and read the sites' sitemaps, which list URLs with their last-modified date.
4. Depth first follows one site's links deeper and deeper, so it can spend a long time in one site (or a trap) and hits one host over and over. Breadth first, through a frontier, spreads the crawl over many hosts and reaches the important, shallow pages first.

</details>

## Self-check

1. Why does the frontier need one queue per host?
2. 800 pages a second at one request per second per host: what does that tell you about the number of hosts in flight?
3. What does a Bloom filter's "maybe" mean for "URL seen?", and why is a false positive acceptable here?
4. Why isn't a checksum enough to find duplicate content?
5. A worker crashes after taking 100 URLs from the frontier. What should happen to them?

<details>
<summary>Answers</summary>

1. So that each host's URLs are fetched one at a time with a delay between them. With one shared queue, the links from a page, which mostly point to the same host, would be fetched together and overload it.
2. At least 800 hosts must be fetched at the same time, and in practice thousands, since some are slow. The frontier must keep many hosts ready, not just many URLs.
3. "Maybe" means the URL may have been seen; it is checked against the fingerprint store (or skipped). A false positive means the crawler skips one page it hasn't crawled, a small loss compared with the memory saved.
4. A checksum only matches identical bytes. Pages that differ by a timestamp, an ad or a session ID get different checksums. Simhash gives similar pages similar fingerprints, so near duplicates are found too.
5. They return to the frontier, because a URL is only removed once its result is stored. Another worker fetches them; at worst a page is fetched twice.

</details>

## Related

- [Consistent hashing](../02-building-blocks/consistent-hashing.md): assigning hosts to downloader servers.
- [Key-value store](../02-building-blocks/key-value-store.md): a fit for the URL and content fingerprint stores.
- [Domain names and DNS](../../basics/01-internet/domain-names-and-dns.md): the lookup every fetch starts with, and why the crawler caches it.
- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): queues between the crawler's stages.
- [Hash maps and sets](../../dsa/02-arrays-and-hashing/hash-maps-and-sets.md): the "seen" sets at small scale.
- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): pages per second, bandwidth and storage.
- [Search autocomplete](search-autocomplete.md): another pipeline that collects data offline and serves a compact result online.
- [BFS and DFS on graphs and grids](../../dsa/12-graphs/bfs-and-dfs-on-graphs-and-grids.md): breadth-first search and the visited set at small scale.
- [Bit manipulation](../../dsa/19-bit-manipulation/bit-manipulation.md): setting and testing single bits, what a Bloom filter is built from.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 9: Design a web crawler.
- [RFC 9309: Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309): robots.txt rules, caching for at most 24 hours, and what to do when the file is missing or unreachable.
- [Robots.txt introduction and guide (Google Search Central)](https://developers.google.com/search/docs/crawling-indexing/robots/intro): how a large crawler reads robots.txt.
- [Reduce Google crawl rate (Google for Developers)](https://developers.google.com/search/docs/crawling-indexing/reduce-crawl-rate): how sites ask a crawler to slow down.
- [Sitemaps protocol (sitemaps.org)](https://www.sitemaps.org/protocol.html): lists of a site's URLs with last-modified dates, used to find and prioritise pages.
- [Detecting near-duplicates for web crawling (Google Research)](https://research.google/pubs/detecting-near-duplicates-for-web-crawling/): simhash fingerprints for finding nearly identical pages.
- [Common Crawl](https://commoncrawl.org/): an open repository of web crawl data, useful to see what a large crawl produces.
