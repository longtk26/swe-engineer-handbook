---
title: Back-of-the-envelope estimation
track: system-design
section: 01-foundations
group: Foundations
source: System Design Interview, vol. 1, chapter 2
status: draft
last_reviewed:
---

# Back-of-the-envelope estimation

> **TL;DR:** A quick calculation, with rounded numbers, of how much traffic, storage and bandwidth a system needs. Start from a few assumptions (daily users, actions per user, size of one item, how long data is kept), divide by about 100,000 seconds a day to get **QPS**, double it for the **peak**, and multiply sizes by counts for **storage** and **bandwidth**. The point isn't an exact answer; it's knowing which order of magnitude you're designing for.

## Why it matters

The numbers decide the design. 50 writes per second fit on one database; 50,000 need sharding. 10 GB of hot data fits in one cache server's memory; 10 TB doesn't. Serving 60 Gbps of images from your own servers isn't realistic, so you need a CDN. Without an estimate, every box in your diagram is a guess.

Interviewers also watch *how* you estimate: do you state your assumptions, round sensibly, keep the units straight, and then use the result to make a decision?

## How it works

![From four assumptions to the numbers that drive the design: requests per day become average and peak QPS, and item size times count becomes storage and bandwidth](diagrams/estimation-flow.drawio.svg)

Every result comes from the same few assumptions, so state them first and the rest is multiplication and division.

### Numbers to know by heart

**Powers of two.** Data sizes are counted in powers of two, and each step of 2¹⁰ is close to a thousand:

| Power | Exact value | Roughly | Unit |
|---|---|---|---|
| 2¹⁰ | 1,024 | a thousand | 1 KB |
| 2²⁰ | 1,048,576 | a million | 1 MB |
| 2³⁰ | 1,073,741,824 | a billion | 1 GB |
| 2⁴⁰ | about 1.1 × 10¹² | a trillion | 1 TB |
| 2⁵⁰ | about 1.1 × 10¹⁵ | a quadrillion | 1 PB |

So a million items of 1 KB each is about 1 GB, and a billion of them is about 1 TB.

**Time.** A day has 86,400 seconds. Round it to **10⁵**: dividing by 100,000 is easy in your head, and the error (about 15%) doesn't change any decision. A month is about 2.5 million seconds; a year about 30 million.

**Latency.** How long common operations take, in orders of magnitude. The first five rows come from Peter Norvig's table of timings on a typical PC; the last two are rough rules of thumb for today's hardware:

| Operation | Time | Compared with memory |
|---|---|---|
| Read from L1 cache | 0.5 ns | |
| Read from main memory | 100 ns | 1× |
| Read 1 MB in a row from memory | 250 µs | |
| Disk seek (spinning disk) | 8 ms | 80,000× |
| Round trip from the US to Europe and back | 150 ms | |
| Random read from an SSD (rule of thumb) | about 100 µs | 1,000× |
| Round trip inside one data centre (rule of thumb) | about 0.5 ms | |

What to take from it:

- Memory is fast; disk seeks are slow. Keep hot data in memory, and read disk in long runs, not random jumps.
- Crossing an ocean costs over 100 ms, far more than anything inside a data centre. Users far away need a server or a CDN near them.
- Compress data before sending it over a slow link: the CPU time is cheap next to the network time saved.

**Availability.** Availability is the share of time (or of requests) a service works, written as a number of **nines**. Each extra nine cuts the allowed downtime by ten:

| Availability | Down per year | Down per 30-day month |
|---|---|---|
| 99% (two nines) | 3.65 days | 7.2 hours |
| 99.9% (three nines) | 8.8 hours | 43 minutes |
| 99.99% (four nines) | 53 minutes | 4.3 minutes |
| 99.999% (five nines) | 5.3 minutes | 26 seconds |

Cloud providers publish an availability target for each service in its **SLA** (service level agreement). A system built from several services that must all work is less available than any one of them: two services at 99.9% each give at most about 99.8% together.

### The method

1. **State the assumptions.** Daily active users (DAU), actions per user per day, the size of one item, the read-to-write ratio, how long data is kept. Ask the interviewer for them; if they leave it to you, pick round numbers and say them out loud.
2. **QPS (queries per second).** Requests per day ÷ 10⁵. Do writes and reads separately: they land on different parts of the system.
3. **Peak QPS.** Traffic isn't flat over a day. Multiply the average by 2 to 3, or more for bursty products (a live event, a sale).
4. **Storage.** New items per day × item size × days kept. Then multiply by the number of copies (replicas, backups) if it matters for the decision.
5. **Bandwidth.** QPS × size of one response, for data going out; write QPS × item size for data coming in.
6. **Turn each number into a decision.** "35,000 reads per second at peak: one database can't take it, so reads go through a cache and a CDN."

### A worked example: a photo-sharing app

Assumptions, agreed with the interviewer:

| Assumption | Value |
|---|---|
| Daily active users | 50 million |
| Photos uploaded per user per day | 0.2 (one in five users uploads one) |
| Photos viewed per user per day | 30 |
| Average photo size after compression | 500 KB |
| Metadata per photo (owner, caption, time, location) | 1 KB |
| Photos kept | 5 years |

**Traffic**

- Uploads: 50 M × 0.2 = 10 M a day → 10 M ÷ 10⁵ = **100 writes per second**, about 250 at peak.
- Views: 50 M × 30 = 1.5 B a day → 1.5 B ÷ 10⁵ = **15,000 reads per second**, about 35,000 at peak.
- Reads to writes: 150 to 1. This is a read-heavy system: design the read path first.

**Storage**

- Photos: 10 M × 500 KB = 5 TB a day → 5 TB × 365 ≈ 1.8 PB a year → about **9 PB over five years**, before copies.
- Metadata: 10 M × 1 KB = 10 GB a day → about **18 TB over five years**.

**Bandwidth**

- Out: 15,000 views per second × 500 KB = 7.5 GB/s, about **60 Gbps** on average.
- In: 100 uploads per second × 500 KB = **50 MB/s**.

**What the numbers decide**

| Number | Decision |
|---|---|
| 9 PB of photos | Photos go to object storage, not the database; the database keeps only metadata |
| 60 Gbps out, 15,000 reads per second | Photos are served by a CDN; most views never reach our servers |
| 18 TB of metadata, 100 writes per second | The write load fits one primary; the size will need sharding within a few years (or a NoSQL store from the start) |
| 150 : 1 reads to writes | Cache the metadata of recent and popular photos; read replicas for the rest |

## In practice

- **Round boldly, and say so.** "86,400 seconds, call it 10⁵" is what interviewers expect. Keep one significant digit until the end.
- **Write the numbers down** where the interviewer can see them: a corner of the whiteboard or the notes panel. You'll come back to them in the deep dive.
- **Estimate only what changes a decision.** If the storage is clearly small, say "storage is a few gigabytes, so it isn't a concern" and move on. Two or three minutes is usually enough.
- **Number of servers:** divide the peak QPS by what one server can handle, which you measure in a load test or assume out loud ("say 1,000 requests per second per server"), then add spares so the loss of one server or one zone doesn't overload the rest.
- **Cache size** has a common shortcut: cache the hot fraction (often 20%) of a day's distinct reads, and check whether it fits in the memory of one or a few cache servers.

## Pitfalls

- **Mixing bits and bytes.** Network speeds are in bits per second (Gbps), storage in bytes. 7.5 GB/s is 60 Gbps, not 7.5.
- **Losing the units.** Write the unit after every number; most mistakes are a missing "per day" or "thousand".
- **Forgetting the peak and the copies.** Average QPS sizes nothing; peak QPS does. Stored data is usually kept three times (replicas) plus backups.
- **Estimating and then ignoring it.** A number that leads to no decision wasted the time. End each estimate with what it means for the design.

## Self-check

1. A chat app has 20 million daily users who send 40 messages each. What is the average write QPS, and roughly the peak?
2. Each message in that app is 200 bytes and is kept forever. How much storage does one year add, before replication?
3. Why is it fine to divide by 10⁵ instead of 86,400?
4. A service needs 99.99% availability and depends on three other services that must all work. What can you say about the availability each of them needs?
5. Your estimate says 2 GB of hot data. What does that tell you about the cache?
6. A download service sends 2,000 files per second at 5 MB each. How much outgoing bandwidth is that, in Gbps?

<details>
<summary>Answers</summary>

1. 20 M × 40 = 800 M messages a day; 800 M ÷ 10⁵ = 8,000 writes per second on average, roughly 16,000 to 24,000 at peak.
2. 800 M × 200 bytes = 160 GB a day; × 365 ≈ 58 TB a year, about 60 TB before replication.
3. The result only needs the right order of magnitude. Dividing by 10⁵ overestimates QPS by about 15%, which never changes a design decision, and it's easy to do in your head.
4. The availabilities multiply, so each dependency must be clearly better than 99.99%, around 99.997% or more, or the service needs ways to keep working when one of them fails (a cache, a fallback, a queue).
5. It fits in the memory of a single cache server, so there's no need to shard the cache for size; you might still use a few servers for throughput or availability.
6. 2,000 × 5 MB = 10 GB/s = 80 Gbps. That calls for a CDN.

</details>

## Related

- [Scaling from one server to millions of users](scaling-from-one-server-to-millions-of-users.md): the steps these numbers tell you to take.
- [A framework for system design interviews](a-framework-for-system-design-interviews.md): where the estimate goes in the interview.
- [Big-O: time and space complexity](../../dsa/01-foundations/big-o-time-and-space-complexity.md): the same habit of reasoning in orders of magnitude, for algorithms.
- [Unique ID generator](../02-building-blocks/unique-id-generator.md): powers of two for sizing each part of an ID.
- [URL shortener](../03-case-studies/url-shortener.md): working out a code length from the number of links
- [Web crawler](../03-case-studies/web-crawler.md): pages per second, bandwidth and storage for a crawl
- [News feed](../03-case-studies/news-feed.md): fanout arithmetic, where feed writes outweigh posts by far
- [Search autocomplete](../03-case-studies/search-autocomplete.md): requests per second from users, searches and keystrokes
- [Video streaming platform](../03-case-studies/video-streaming.md): egress bandwidth and CDN cost as the numbers that shape a design
- [File storage and sync](../03-case-studies/file-storage-sync.md): sizing storage, commits and open connections

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 2: Back-of-the-envelope estimation.
- [Teach Yourself Programming in Ten Years (Peter Norvig)](https://norvig.com/21-days.html): the table of approximate timings for operations on a typical PC (cache, memory, disk, network).
- [Embracing Risk (Google SRE book, chapter 3)](https://sre.google/sre-book/embracing-risk/): measuring availability by time and by requests, and what each extra nine costs.
- [Service Level Objectives (Google SRE book, chapter 4)](https://sre.google/sre-book/service-level-objectives/): SLIs, SLOs and SLAs, and how availability targets are chosen.
