---
title: Scaling from one server to millions of users
track: system-design
section: 01-foundations
group: Foundations
source: System Design Interview, vol. 1, chapter 1
status: draft
last_reviewed:
---

# Scaling from one server to millions of users

> **TL;DR:** A system grows one bottleneck at a time. Split the database from the web server, put a **load balancer** in front of several **stateless** web servers, add **read replicas**, a **cache** and a **CDN** for reads, move slow work onto a **message queue**, add a second **data centre** for availability, and finally **shard** the database when one primary can't take the writes. Each step fixes one problem and adds a new one, and naming that new problem is what a design interview listens for.

## Why it matters

Almost every design interview ends up drawing the same core picture: clients, a load balancer, a tier of web servers, a cache, a database with replicas, and a queue with workers. If you know why each box exists and what problem it brings with it, you can draw the high-level design in a few minutes and spend the rest of the interview on the parts that are special to the problem.

It also gives you the answer to "what happens at ten times the traffic?": you walk one step further along the same path.

## How it works

![The architecture after every step: DNS and a CDN in front, a load balancer and stateless web servers, a cache, a session store, a primary with replicas split into shards, and a queue with workers, copied in a second data centre](diagrams/scaled-architecture.drawio.svg)

Every box in this picture was added to fix a bottleneck in the step before it; read the steps below from top to bottom and the boxes appear in that order.

### 1. One server

Everything runs on one machine: the web app, the database and the files. A user's browser asks **DNS** (the internet's phone book, see [Domain names and DNS](../../basics/01-internet/domain-names-and-dns.md)) for the server's IP address, then sends HTTP requests straight to it.

- **Good:** simple, cheap, easy to debug.
- **Breaks when:** the machine runs out of CPU or memory, or it goes down and takes the whole product with it.

### 2. Separate the database

Move the database to its own server. Now the web tier and the data tier can grow on their own, and each gets hardware that fits its work: CPU for the web tier, memory and fast disks for the database.

This is also when you choose the kind of database. A relational database is the safe default; a NoSQL store fits when the data has no relations, the latency budget is tiny, or the volume is huge ([SQL vs NoSQL](../../backend/17-nosql-databases/sql-vs-nosql.md)).

### 3. Scale up or scale out

| | Vertical scaling (scale up) | Horizontal scaling (scale out) |
|---|---|---|
| What you do | Give one server more CPU, RAM, disk | Add more servers |
| Limit | The biggest machine you can buy | Practically none for stateless servers |
| Failure | One server: if it dies, everything stops | One server dies, the others keep serving |
| Cost of the change | None in the code | The code must not assume one server |

Scale up first while it's cheap; scale out when you need more than one machine can give, or when one machine is too big a single point of failure.

### 4. Load balancer

A **load balancer** receives every request on one public address and spreads them over several web servers, which now sit on a private network. It checks each server's health and stops sending traffic to one that fails, so a crash costs capacity, not availability. Adding a server to the pool is how the web tier grows.

### 5. Database replication

The database is now the single point of failure. **Replication** keeps copies: one **primary** takes the writes, and **replicas** copy its changes and serve reads. Most products read far more than they write, so replicas take most of the load.

- If a replica dies, its reads move to the others.
- If the primary dies, a replica is **promoted** to be the new primary.
- The cost: replicas lag behind, so a read right after a write can return old data. How to live with that is in [Data replication](../../backend/16-scaling-databases/data-replication.md).

### 6. Cache

Reads that repeat the same query, or that need heavy work, go to a **cache**: an in-memory store such as Redis in front of the database. A hit takes about a millisecond and never touches the database. The questions it adds are what to cache, how long to keep it, and how to keep it in step with the database ([Caching basics](../../backend/04-caching/caching-basics.md)).

### 7. CDN

Images, videos, JavaScript and CSS don't need your servers at all. A **CDN** (content delivery network) keeps copies on servers close to the users. The first user in a region loads a file from your origin; everyone after them gets the CDN's copy. Pages load faster, and the traffic leaves your servers. You pay per gigabyte and must decide how long files stay cached and how to replace one before it expires: put a version in the file name, or ask the CDN to purge it. Plan for the CDN failing too: the client should fall back to loading files from your origin.

### 8. Stateless web tier

If a web server keeps the user's session in its own memory, that user must always come back to the same server (**sticky sessions**). Adding or removing servers becomes hard, and a crash logs users out.

Move the state out: sessions go to a shared store (Redis or a NoSQL database), files to object storage. Any server can then answer any request, so the load balancer can add and remove servers freely, for example with **autoscaling** on CPU usage. A stateless web tier is the condition for every step after this one.

### 9. More than one data centre

To survive the loss of a whole data centre, and to be close to users in other regions, run the stack in two or more places. **GeoDNS** sends each user to the nearest one; if one fails, all traffic goes to the others.

What gets hard:

- **Data:** each data centre needs the data. Replicate it across regions, and decide what a user sees when the copies disagree.
- **Traffic:** the remaining data centres must be able to take the failed one's load.
- **Deploys and tests:** every release must work in every data centre.

### 10. Message queue

Some work is slow and doesn't need to finish before the user gets an answer: resizing a photo, sending an email, building a report. The web server puts a message on a **queue** and returns at once; **workers** take messages off the queue and do the work. Producers and consumers now scale separately: when the queue grows, add workers. If workers crash, messages wait in the queue instead of being lost ([Message brokers](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md)).

### 11. Logs, metrics and automation

With dozens of servers you can't log in to each one to see what's wrong. Collect **logs** in one place, track **metrics** at three levels (each host's CPU and memory, each tier's latency and errors, business numbers such as sign-ups), and automate builds, tests and deploys ([Observability](../../backend/18-building-for-scale/observability.md)).

Around this point a large web tier is often split into separate **services** (users, posts, payments…) that are deployed and scaled on their own ([Monoliths, SOA and microservices](../../backend/13-architectural-patterns/monoliths-soa-and-microservices.md)).

### 12. Sharding the database

Replicas spread reads, but every write still goes to one primary, and one machine holds all the data. **Sharding** splits the data across several databases, each with its own primary and replicas. A **shard key** decides where each row lives, for example `user_id % 4`.

| Problem it brings | What it means |
|---|---|
| Choosing the shard key | It must spread data and traffic evenly, and most queries must need only one shard |
| Resharding | When a shard fills up, data must move. **Consistent hashing** keeps the move small |
| Hot keys | One celebrity's rows can overload their shard, whatever the key |
| Joins and transactions | They no longer work across shards; data is often **denormalised** so a query reads one shard |

### Each step at a glance

| Step | Fixes | Brings |
|---|---|---|
| Separate database | Web and data tiers fight for one machine | A network hop to the database |
| Load balancer + more web servers | One web server's limit and failure | The web servers must be stateless |
| Replication | Read load; database as a single point of failure | Replication lag; failover |
| Cache | Repeated slow reads | Stale data; invalidation |
| CDN | Static files loaded from far away | Cost; replacing cached files |
| Stateless web tier | Sticky sessions | A shared session store |
| Second data centre | Losing a whole region; distance to users | Data copied across regions |
| Message queue | Slow work inside requests | Retries, duplicates, ordering |
| Sharding | Write load and data size of one primary | Shard key, resharding, hot keys, no joins |

## In practice

- **In an interview,** you rarely walk through all twelve steps. Draw the stateless web tier, the cache, the database with replicas and the queue as your starting point in a few minutes, then spend the time on what the problem needs: sharding for a write-heavy design, a CDN for a media-heavy one, a second region when availability is the main requirement.
- **The short version** of the whole path: keep the web tier stateless, have more than one of everything (no single point of failure), cache what is read often, serve static files from a CDN, shard the data tier when it must grow, split large tiers into services, and monitor and automate everything.
- **Match each box to a requirement.** "I'm adding a CDN because 90% of the traffic is images" is a design decision; adding one because the diagram usually has one isn't.
- **Managed services** do most of these steps for you today: a cloud load balancer ([Elastic Load Balancing](https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html)), a managed database with replicas, a managed cache and a CDN ([CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html)). The interview still expects you to know what each one does and what it costs.

## Pitfalls

- **Scaling before measuring.** A slow page is often a missing index or an N+1 query, not a reason for a cache or shards. Fix the query first.
- **Keeping state on web servers.** A file written to local disk or a session in memory breaks as soon as there are two servers. Make the web tier stateless before you add a load balancer.
- **Forgetting replication lag.** "Write to the primary, read from a replica" means a user may not see their own change. Say how you handle it: read your own writes from the primary, or for a short time after writing.
- **Sharding too early.** Sharding is the most expensive step to undo. A single primary with replicas and a cache carries a large product; shard when the numbers say so.

## Self-check

1. Your product has one web server. Users report that every time you deploy, they are logged out. What is the cause, and which step fixes it?
2. Reads are 95% of your traffic and the database CPU is at 90%. Name two steps that help, and the new problem each one brings.
3. Why does a load balancer improve availability, and not only capacity?
4. A user uploads a profile photo, then refreshes and still sees the old one. Give two places in this architecture where the old photo could come from.
5. When do replicas stop being enough, so that you need to shard? What makes a good shard key?
6. An interviewer asks: "Your design now runs in two data centres. What happens when one of them goes offline?" Walk through the answer.

<details>
<summary>Answers</summary>

1. The sessions live in each web server's memory, so a restart deletes them. Making the web tier stateless (step 8) fixes it: sessions go to a shared store such as Redis, which survives deploys.
2. Read replicas spread reads over more databases, but they bring replication lag: a read right after a write can be old. A cache serves repeated reads from memory, but brings stale data and the work of invalidating keys when data changes.
3. It checks each server's health and stops sending requests to one that fails. A crash then removes some capacity, but users keep getting answers from the other servers.
4. The CDN can still serve the old file if the photo URL didn't change (fix: a new file name or version per upload). The cache can hold the old profile row (fix: delete the key after the write). A replica that lags behind can also return the old row.
5. When the primary can't take the write load, or the data no longer fits on one machine. Replicas only copy the same data; they don't split it. A good shard key spreads data and traffic evenly, keeps most queries on one shard (for example everything about one user), and doesn't create hot spots.
6. GeoDNS stops sending users to the failed data centre, and all traffic goes to the remaining one. That one must have room for the extra load. Data written in the failed data centre and not yet copied may be missing until it comes back, so say how data is replicated across regions and what users may see in the meantime.

</details>

## Related

- [Back-of-the-envelope estimation](back-of-the-envelope-estimation.md): the numbers that tell you which of these steps a design needs.
- [A framework for system design interviews](a-framework-for-system-design-interviews.md): when to draw this picture in the interview.
- [Caching basics](../../backend/04-caching/caching-basics.md): cache patterns, invalidation and the ways a cache fails.
- [Data replication](../../backend/16-scaling-databases/data-replication.md): primaries, replicas, lag and failover.
- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): the queue between web servers and workers.
- [SQL vs NoSQL: when to use which](../../backend/17-nosql-databases/sql-vs-nosql.md): choosing the database in step 2.
- [Monoliths, SOA and microservices](../../backend/13-architectural-patterns/monoliths-soa-and-microservices.md): splitting the web tier into services once it grows.
- [Observability: instrumentation, monitoring and telemetry](../../backend/18-building-for-scale/observability.md): logs and metrics across many servers.
- [Consistent hashing](../02-building-blocks/consistent-hashing.md): keeping resharding small.
- [Key-value store](../02-building-blocks/key-value-store.md): sharding and replication combined in one store.
- [Unique ID generator](../02-building-blocks/unique-id-generator.md): IDs that still work once the database is sharded.
- [Rate limiter](../02-building-blocks/rate-limiter.md): shared counters for a stateless web tier.
- [Notification system](../03-case-studies/notification-system.md): slow work moved onto queues and workers, per channel.
- [Chat system](../03-case-studies/chat-system.md): stateful WebSocket servers next to a stateless web tier.
- [Video streaming platform](../03-case-studies/video-streaming.md): the CDN and queue steps at their largest.
- [File storage and sync](../03-case-studies/file-storage-sync.md): sharding metadata by folder.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 1: Scale from zero to millions of users.
- [VI. Processes (The Twelve-Factor App)](https://12factor.net/processes): why app processes should be stateless and share nothing, with state kept in a backing service.
- [What is Elastic Load Balancing? (AWS docs)](https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html): a managed load balancer, its health checks and how it spreads traffic.
- [What is Amazon CloudFront? (AWS docs)](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html): how a CDN serves files from edge locations close to users.
