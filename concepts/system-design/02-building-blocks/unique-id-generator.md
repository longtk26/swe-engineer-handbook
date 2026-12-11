---
title: Unique ID generator
track: system-design
section: 02-building-blocks
group: Building block
source: System Design Interview, vol. 1, chapter 7
status: draft
last_reviewed:
---

# Unique ID generator

> **TL;DR:** Many servers need to create IDs at the same time without asking each other, and the IDs must never collide. The common answer is a Snowflake-style 64-bit ID: a **timestamp** in milliseconds, a **machine ID** and a **sequence number** that counts IDs within the same millisecond. Each server builds IDs alone, with no network call, and the IDs sort roughly by creation time. The decision that matters most is what you need from the ID (numeric, 64 bits, sortable, unguessable), because that decides between Snowflake, a UUID and a central counter.

## Requirements

**Functional**

- "Must IDs be unique across every server and data centre?" Yes, always.
- "Must they sort by creation time?" Roughly: an ID made later should usually be larger, so lists such as messages or posts can be sorted and paged by ID.
- "Numbers or strings? How long?" Numbers that fit in 64 bits, so they work as a `BIGINT` primary key and in every language's integer type.
- "Do they need to go up by exactly one?" No. Gaps are fine.
- "Must they be hard to guess?" Not for internal IDs. Public IDs that reveal a count or a time are covered in the follow-ups.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 20,000 IDs per second at peak across all services, growing tenfold |
| Latency | Creating an ID takes microseconds: no network call on the hot path |
| Availability | ID creation keeps working when any one server, or the network between servers, fails |
| Lifetime | The scheme lasts for decades before it runs out of time or bits |

**Out of scope:** short, human-friendly codes such as URL shortener keys, which are a separate problem.

## Estimation

| Assumption | Value |
|---|---|
| Peak IDs per second | 20,000 today, 200,000 in a few years |
| Servers creating IDs | up to 500, across 3 data centres |
| Rows that will use these IDs | about 10 billion over the system's life |

- **Per server:** even if one server made all 200,000 IDs a second, that's 200 per millisecond. A 12-bit sequence gives 4,096 per millisecond per server, which is plenty.
- **Machines:** 500 servers need at least 9 bits (512); 10 bits (1,024) leaves room.
- **Time:** 41 bits of milliseconds is 2⁴¹ ms, about **69 years** from the chosen start date.
- **Size:** 10 billion 8-byte IDs is 80 GB per index that holds them; as 16-byte UUIDs, 160 GB. Every secondary index in most relational databases also stores the primary key, so the difference repeats.

## API and data model

The generator is usually a library inside each service, not a network call:

```python
gen = IdGenerator(machine_id=137)
gen.next_id()   # → 1867265305239379968
```

Where an ID service is shared by many languages, the same thing sits behind an endpoint:

```http
POST /ids?count=100      → 200 {"ids": [1867265305239379968, …]}
```

![A 64-bit ID: 1 unused sign bit, 41 bits of milliseconds since a custom start date, 10 bits of machine ID and 12 bits of sequence](diagrams/snowflake-id-layout.drawio.svg)

Read from the left, the bits sort by time first, so a larger ID was almost always created later.

| Part | Bits | Range | Set when |
|---|---|---|---|
| Sign | 1 | Always 0, so the ID stays positive in signed 64-bit types | Never |
| Timestamp | 41 | About 69 years of milliseconds from a custom start date | Each ID |
| Machine ID | 10 | 1,024 generators (often split into 5 bits of data centre and 5 of machine) | Once, at startup |
| Sequence | 12 | 4,096 IDs per millisecond per generator | Each ID; back to 0 every new millisecond |

## High-level design

The options, from simplest to most independent:

| Option | How it works | Good | Bad |
|---|---|---|---|
| One database's auto-increment | Every insert takes the next number | Simple, small, perfectly ordered | One database for every insert: a bottleneck and a single point of failure |
| Several databases, each stepping by k | With k servers, server 1 gives 1, k+1, 2k+1…; server 2 gives 2, k+2… | No single point of failure | Order across servers is lost; adding a server changes k for everyone |
| Ticket server | A dedicated database hands out numbers; Flickr ran two, one for odd and one for even IDs | Numeric, simple, works with any database | Still a network call per ID (or per batch); the ticket servers must stay up |
| UUID version 4 | 122 random bits | No coordination at all | 128 bits; random, so it doesn't sort, and inserts land all over a B-tree index |
| UUID version 7 | A 48-bit millisecond timestamp, then random bits | No coordination; sorts by time | Still 128 bits, too big for a 64-bit integer |
| Snowflake-style ID | Timestamp, machine ID, sequence in 64 bits | No coordination on the hot path; 64 bits; sorts by time | Needs a unique machine ID per generator and clocks that don't go backwards |

**Choice:** a Snowflake-style ID, the only option that is numeric, fits in 64 bits, sorts by time and needs no network call per ID.

How a generator makes one ID:

1. Read the current time in milliseconds since the custom start date.
2. If it's the same millisecond as the last ID, add one to the sequence. If the sequence is full (4,096 already used), wait for the next millisecond.
3. If it's a new millisecond, reset the sequence to 0.
4. Shift the parts into place: `timestamp << 22 | machine_id << 12 | sequence`.

## Deep dives

### Giving each generator a unique machine ID

Two generators with the same machine ID will make the same IDs. This is the one thing that must be coordinated.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Configuration | Each server's ID is set in its config | Simple for a fixed fleet | Error-prone with autoscaling; a copy-paste mistake causes duplicates |
| Coordination service | At startup a server claims a free ID in ZooKeeper or etcd and holds it with a lease | Safe with autoscaling | Startup depends on that service (generating does not) |
| Derived from the host | Low bits of the IP address, or the container's ordinal | No extra service | Collisions when addresses are reused or the bits are too few |

**Choice:** claim an ID with a lease from a coordination service at startup. The generator keeps working if the coordination service goes down later, and stops only if it can't renew its lease, so a second server can never take the same ID.

### Clocks that go backwards

Server clocks drift and are corrected by NTP (Network Time Protocol). If a correction moves the clock back, the generator could reuse a timestamp it has already used, with the same machine ID and sequence: a duplicate.

- Remember the last timestamp used. If the clock reads earlier than that, **wait** until it catches up when the gap is small (a few milliseconds), and **refuse** to make IDs, with an alert, when it's large.
- Configure NTP to slow the clock down gradually (slew) rather than jump it.

### How sortable is "sortable"

IDs from one generator are in strict order. IDs from different generators are only ordered to the millisecond and within the clock difference between machines: an ID made at 12:00:00.005 on one server can be smaller than one made at 12:00:00.004 on another whose clock runs slightly ahead. This is "roughly sorted", which is enough for feeds and pagination, but not for anything that needs exact global order, such as a bank ledger.

### Running out

- **Of time:** 41 bits last about 69 years from the custom start date, so set it close to the launch date, not to 1970.
- **Of sequence:** 4,096 IDs in one millisecond on one generator. Beyond that the generator waits for the next millisecond; if that happens often, take bits from the machine ID or time and give them to the sequence.
- **Of machines:** 1,024 generators. If the fleet will grow past that, run generators per service instead of per server, or rebalance the bits up front.

## Bottlenecks and trade-offs

- **What breaks first:** almost nothing on the hot path, since each generator works alone. The risks are configuration ones: duplicate machine IDs and clock jumps.
- **Information leaks:** a Snowflake ID reveals when it was made and which machine made it. For public IDs that shouldn't reveal growth (orders per day), show a separate random identifier.
- **JavaScript:** numbers above 2⁵³ lose precision in JavaScript, and these IDs are larger. Send them to browsers as strings.
- **At ten times the scale:** still fine per generator; check the machine ID bits against the size of the fleet.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Unique, sortable or not, numeric or not, length, IDs per second. Work out the bits each part needs |
| 2. Propose a high-level design and get buy-in | 15 min | Compare auto-increment, stepped databases, ticket server, UUIDs and Snowflake against the requirements, and choose |
| 3. Deep dive | 20 min | Offer the bit layout and its limits first, then assigning machine IDs, then clocks going backwards |
| 4. Wrap up | 5 min | How sortable the IDs really are, information leaks, JavaScript precision, growth |

## Follow-up questions

1. Your IDs are public in URLs, and competitors use them to count your daily orders. What do you change?
2. Why can't you just use the database's auto-increment column once the data is sharded?
3. When would you pick UUID version 7 over a Snowflake-style ID?
4. MongoDB's ObjectId is 12 bytes: a 4-byte timestamp in seconds, a 5-byte random value per process and a 3-byte counter. How does it compare?

<details>
<summary>Answers</summary>

1. Keep the Snowflake ID internally and show a different, random identifier publicly (a random 64-bit or 128-bit value with its own unique index), so outsiders can't read the time or count from it.
2. Each shard counts on its own, so two shards give the same number. You'd have to step by the number of shards, which breaks when you add one, or keep a central counter, which is a bottleneck.
3. When 128 bits are fine (for example IDs stored as strings or the database's UUID type) and you want zero coordination: no machine IDs to hand out. It keeps time order, unlike version 4, so inserts stay at the end of the index.
4. Same idea, different trade-off: time first, then something unique per process, then a counter. A random value replaces the assigned machine ID, so no coordination is needed, at the cost of 96 bits instead of 64 and a small chance of collision between processes.

</details>

## Self-check

1. Why does putting the timestamp in the highest bits make the IDs sort by time?
2. How many IDs can one generator make per second with a 12-bit sequence, and what happens when that's exceeded in one millisecond?
3. Two servers start with the same machine ID. What goes wrong, and how do you prevent it?
4. A server's clock is moved back by 50 ms. What could happen, and what should the generator do?
5. Why do random UUIDs make a B-tree primary key slower to insert into than time-ordered IDs?

<details>
<summary>Answers</summary>

1. Integers compare from the highest bit down. Since the timestamp fills the highest bits, an ID with a later timestamp is larger whatever its machine ID and sequence.
2. 4,096 per millisecond, so up to about 4 million per second. When the 4,096 are used up within a millisecond, the generator waits until the next millisecond and restarts the sequence at 0.
3. Whenever both make an ID in the same millisecond with the same sequence number, they produce the same ID. Prevent it by having each server claim its machine ID with a lease from a coordination service, so no two live servers can hold the same one.
4. It could reach a timestamp it has already used and repeat IDs it already made. The generator should remember the last timestamp it used, and wait for the clock to catch up (for a small gap) or refuse and alert (for a large one).
5. Random IDs land at random places in the index, so inserts touch and split pages all over it and fewer of them stay in memory. Time-ordered IDs always land at the end, so inserts touch the same few pages.

</details>

## Related

- [Key-value store](key-value-store.md): uses IDs like these as keys without a central counter.
- [Database indexes](../../backend/16-scaling-databases/database-indexes.md): why random primary keys make B-tree inserts slower.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): sharding, which is what breaks auto-increment IDs.
- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): powers of two for sizing each part of the ID.
- [URL shortener](../03-case-studies/url-shortener.md): why a 64-bit ID is too long for a short code, and leasing number blocks instead
- [Notification system](../03-case-studies/notification-system.md): notification IDs created without a central counter
- [News feed](../03-case-studies/news-feed.md): time-sortable post IDs used for merging feeds and cursor pagination
- [Chat system](../03-case-studies/chat-system.md): sortable message IDs that give every device the same order
- [Video streaming platform](../03-case-studies/video-streaming.md): video IDs created without a central counter

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 7: Design a unique ID generator in distributed systems.
- [twitter-archive/snowflake (GitHub)](https://github.com/twitter-archive/snowflake): the original Snowflake service for generating unique IDs at scale.
- [RFC 9562: Universally Unique IDentifiers (UUIDs)](https://www.rfc-editor.org/rfc/rfc9562): UUID versions, including version 7 with a 48-bit Unix millisecond timestamp.
- [Ticket Servers: Distributed Unique Primary Keys on the Cheap (Flickr engineering blog)](https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/): two MySQL ticket servers handing out odd and even IDs.
- [ObjectId() (MongoDB docs)](https://www.mongodb.com/docs/manual/reference/method/ObjectId/): a 12-byte ID made of a timestamp, a random value and a counter.
- [NTP Documentation](https://www.ntp.org/documentation/): how servers keep their clocks in step.
