---
title: URL shortener
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 8
status: draft
last_reviewed:
---

# URL shortener

> **TL;DR:** A URL shortener stores a mapping from a short code to a long URL and answers each click with a redirect. Each web server takes a block of numbers from a shared counter, turns each number into a 7-character **base-62** code, and writes the pair to a database sharded by code. Redirects are served from a cache because a link never changes. The decision that matters most is how codes are generated: hashing the long URL needs collision checks, while numbering links guarantees unique, short codes but makes them guessable unless the numbers are shuffled.

## Requirements

**Functional**

- "What does it do?" Given a long URL, return a short one such as `https://sho.rt/1hGkyKQ`. Opening the short URL redirects to the long one.
- "How short?" As short as possible: letters and digits only.
- "Can links be edited or deleted?" No editing. Links expire after five years by default.
- "Custom aliases, analytics?" Click counts per link, yes. Custom aliases are a follow-up.
- "Does shortening the same long URL twice give the same code?" Not required: each request gets its own code, so each user gets their own click counts.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 40 million new links a day; 20 clicks for every link created |
| Latency | A redirect in under 50 ms for most users |
| Availability | Redirects keep working when servers fail: a broken short link breaks every page it was posted on |
| Consistency | A new link must work as soon as its creator gets it back |

**Out of scope:** user accounts and billing, link previews, and editing a link's destination.

## Estimation

| Assumption | Value |
|---|---|
| New links a day | 40 million |
| Clicks per link created | 20 |
| Kept for | 5 years |
| Size of one row (long URL averages 200 bytes, plus metadata and index) | about 500 bytes |

- **Writes:** 40 M ÷ 10⁵ = **400 per second**, about 1,000 at peak.
- **Redirects:** 20 × 400 = **8,000 per second**, about 20,000 at peak.
- **Links over five years:** 40 M × 365 × 5 ≈ **73 billion**.
- **Code length:** with 62 characters (0–9, a–z, A–Z), 6 characters give 62⁶ ≈ 57 billion codes, which isn't enough; 7 give 62⁷ ≈ **3.5 trillion**, plenty.
- **Storage:** 73 B × 500 bytes ≈ **37 TB** over five years: too big for one database server, so shard.
- **Cache:** if a fifth of a day's 800 million clicks go to the hottest links, caching those rows takes 160 M × 500 bytes ≈ 80 GB, which fits in a small cache cluster.

## API and data model

```http
POST /api/v1/links
{"long_url": "https://example.com/a/very/long/path?with=params"}
→ 201 {"short_url": "https://sho.rt/1hGkyKQ", "expires_at": "2031-12-11"}

GET /1hGkyKQ
→ 302 Found
  Location: https://example.com/a/very/long/path?with=params
```

| Table | Fields | Notes |
|---|---|---|
| `links` | `code` (primary key, 7 chars), `long_url`, `owner_id`, `created_at`, `expires_at` | Sharded by `code`; read by `code` only |
| `clicks` | `code`, minute, count | Aggregated from click events, not written on the redirect path |

## High-level design

![The write path takes a number from a leased block, encodes it in base 62 and stores the row; the redirect path reads the code from the cache, falls back to the database, answers with a redirect, and sends a click event to a queue](diagrams/url-shortener-architecture.drawio.svg)

The two paths share only the database: writes are rare and go straight to it, and redirects almost always stop at the cache.

**Shortening a URL**

1. The request reaches a web server through the load balancer. The rate limiter checks the caller's quota first.
2. The server validates the long URL (a real `http` or `https` URL, not on a blocklist).
3. It takes the next number from the block it has leased from the counter, and encodes it in base 62.
4. It writes the row to the shard that owns the code, and returns the short URL.

**Following a short URL**

1. A browser requests `GET /1hGkyKQ`.
2. The web server looks up the code in the cache, and on a miss reads the database and fills the cache.
3. If the code doesn't exist or has expired, it answers `404`. Otherwise it answers with a redirect to the long URL.
4. It puts a click event on a queue; a worker adds the clicks up per minute. The redirect never waits for analytics.

## Deep dives

### Generating the short code

| Option | How it works | Good | Bad |
|---|---|---|---|
| Hash the long URL | Take the first 7 characters of a hash (such as MD5 or SHA-256) of the URL; on a collision, append a salt and hash again | No coordination; the same URL can give the same code | Every write must check for collisions, which gets more frequent as the table fills; a Bloom filter makes the check cheaper but not free |
| Random code | Pick 7 random characters, insert, retry if taken | No coordination | The same collision checks, and retries grow as the space fills |
| Unique number in base 62 | Get a unique number, write it in base 62 | Never collides; 7 characters cover 3.5 trillion links | Needs a source of unique numbers; consecutive codes are guessable |

The source of numbers matters too. A Snowflake-style 64-bit ID ([Unique ID generator](../02-building-blocks/unique-id-generator.md)) is unique without coordination but too large: numbers up to 2⁶³ need 11 base-62 characters. A shared counter stays small (73 billion links fit in 7 characters), and becomes cheap if each web server **leases a block** of numbers, say one million at a time, and hands them out from memory. A server that crashes wastes the rest of its block, which is harmless.

**Base 62 in one line:** divide by 62 repeatedly and map each remainder to a character. 1,000 = 16 × 62 + 8, so with the alphabet `0–9a–zA–Z` it becomes `g8`. The first 7-character code is 62⁶ = 56,800,235,584, written `1000000`.

**Choice:** leased number blocks encoded in base 62. To stop anyone from walking through every link by counting, pass each number through a reversible shuffle before encoding (for example, multiplying by a large constant that has no common factor with 62⁷, modulo 62⁷). Codes stay unique and 7 characters long, but neighbours no longer look alike.

### 301 or 302

| Redirect | What the browser does | Good | Bad |
|---|---|---|---|
| `301 Moved Permanently` | May cache the redirect and skip our servers on the next click | Less load on us; faster repeat clicks | We stop seeing repeat clicks, so analytics undercount; we can't later disable a link for that browser |
| `302 Found` | Asks us every time | Every click is counted; a link can be taken down at once | Every click costs us a request |

**Choice:** `302`, because click counts are a requirement and abusive links must be removable. Without analytics, a `301` (or a `302` with a `Cache-Control` lifetime) saves most of the traffic.

### Serving 20,000 redirects a second

- **Cache:** a link never changes, so caching it is easy: no invalidation except on delete or expiry. Cache-aside with a TTL of a day keeps the hot links in memory ([Caching basics](../../backend/04-caching/caching-basics.md)).
- **Database:** the only query is "get the row for this code", so a key-value store or a relational database sharded by code both work. Spread the shards with [consistent hashing](../02-building-blocks/consistent-hashing.md) so adding one moves few rows.
- **Not-found codes:** bots try random codes. Cache "not found" for a short time too, or check a Bloom filter of existing codes first, so random guesses don't reach the database.
- **Far-away users:** run the redirect service in several regions with a read replica of the links in each. A new link must be readable at once by its creator, so the creator's region writes and reads its own copy first.

### Abuse

Short links hide where they lead, which makes them popular for phishing and spam.

- [Rate limit](../02-building-blocks/rate-limiter.md) link creation per user and per IP.
- Check new long URLs against a list of known malicious sites, and re-check popular links later.
- Let anyone report a link, and make disabling it instant (another reason to prefer `302`).

## Bottlenecks and trade-offs

- **What breaks first:** a link that goes viral sends all its clicks to one cache key. A local cache in each web server for the hottest few thousand codes absorbs it.
- **The counter:** if the counter is down, servers keep handing out their current block, so writes continue for a while. Run it as a small replicated service.
- **Expired links:** delete them in a background job, and decide whether codes are ever reused (safer not to: an old printed link would suddenly lead somewhere else).
- **What to monitor:** redirect latency and error rate, cache hit ratio, 404 rate (a spike means scanning), and the click queue's backlog.
- **At ten times the scale:** more shards and cache nodes; 7 characters still cover the links for years, and an 8th character multiplies the space by 62.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Links a day, read-to-write ratio, how long links live, analytics. Work out the code length from the number of links |
| 2. Propose a high-level design and get buy-in | 10 min | The two endpoints, the `links` table, the write path and the redirect path |
| 3. Deep dive | 25 min | Offer code generation first (hash vs numbering, base 62, guessability), then 301 vs 302, then scaling redirects with a cache and shards |
| 4. Wrap up | 5 min | Viral links, abuse, expiry, monitoring |

## Follow-up questions

1. How would you support custom aliases such as `sho.rt/summer-sale`?
2. Two users shorten the same long URL. Should they get the same code?
3. How do you count unique visitors per link, not just clicks?
4. The service must run in three regions. Where do new links get written?

<details>
<summary>Answers</summary>

1. Store them in the same table with the alias as the code, after checking it's free (a unique insert that fails if taken). Keep aliases out of the numbered code space, for example by requiring a character the generator never produces, or a minimum length different from 7.
2. Not by default: separate codes give each user their own click counts and let one user delete their link without affecting the other. If storage matters more, keep an index from a hash of the long URL to its code and return the existing code, per user or globally.
3. Send a visitor identifier (a cookie or a hash of IP and user agent) with each click event, and count distinct values per link with a HyperLogLog sketch, which estimates distinct counts in a few kilobytes per link.
4. Give each region its own blocks of numbers so codes never clash, write the row in the creator's region, and replicate it to the others asynchronously. Redirects in another region may miss a link for a second or two; a miss there can fall back to asking the home region before answering `404`.

</details>

## Self-check

1. Why are 7 characters enough for 73 billion links, and 6 not?
2. Compare hashing the long URL with numbering links. Which one needs a collision check, and why?
3. Why does a Snowflake-style 64-bit ID make a poor short code here?
4. When would you answer with `301` instead of `302`?
5. A bot requests millions of random codes. What does it cost you, and how do you stop it reaching the database?

<details>
<summary>Answers</summary>

1. 62⁶ is about 57 billion, fewer than the links; 62⁷ is about 3.5 trillion, far more than needed.
2. Hashing needs the check: two different URLs can share the first 7 characters of their hashes, so each write must look for an existing code and retry with a salt. Numbering never collides, because each number is handed out once.
3. Its values go up to 2⁶³, which takes up to 11 base-62 characters. A counter that has handed out 73 billion numbers needs only 7.
4. When analytics and taking links down don't matter: browsers can then cache the redirect and skip our servers, which saves load. With click counts as a requirement, `302` is the right default.
5. Each random code misses the cache and queries the database. Cache "not found" answers briefly, check a Bloom filter of existing codes before the database, and rate limit by IP.

</details>

## Related

- [Unique ID generator](../02-building-blocks/unique-id-generator.md): why a 64-bit ID is too long here, and the counter alternatives.
- [Rate limiter](../02-building-blocks/rate-limiter.md): limiting link creation per user and per IP.
- [Consistent hashing](../02-building-blocks/consistent-hashing.md): spreading links over database shards and cache nodes.
- [Caching basics](../../backend/04-caching/caching-basics.md): cache-aside for the redirect path.
- [HTTP](../../basics/01-internet/http.md): status codes and the `Location` header behind every redirect.
- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): working out the code length and storage.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 8: Design a URL shortener.
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110): `301 Moved Permanently` and `302 Found`, and which responses caches may store.
- [RFC 3986: Uniform Resource Identifier (URI): Generic Syntax](https://www.rfc-editor.org/rfc/rfc3986): what makes a valid URL, for validating the long URL.
