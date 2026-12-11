---
title: News feed
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 11
status: draft
last_reviewed:
---

# News feed

> **TL;DR:** A news feed shows each user the latest posts from the accounts they follow. Posts are stored once; what each user's feed holds is a short list of **post IDs** in a cache, filled when someone they follow posts (**fanout on write**). Reading a feed is then one cache lookup plus a batch fetch of the posts and authors (**hydration**). The decision that matters most is fanout: pushing every post into every follower's feed makes reads fast but breaks for accounts with millions of followers, so their posts are **pulled at read time** and merged in.

## Requirements

**Functional**

- "Friends or followers?" Followers: you follow an account without it following you back, so an account can have millions of followers.
- "What's in a post?" Text, plus images or videos.
- "In what order?" Newest first. Ranking by interest is out of scope for now.
- "How many accounts can a user follow?" Up to 5,000.
- "Web, mobile or both?" Both, through the same API.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 50 million daily active users |
| Latency | A feed page loads in under 200 ms |
| Freshness | A new post appears in followers' feeds within a few seconds; a short delay is fine |
| Availability | Reading the feed keeps working even when posting is degraded |

**Out of scope:** ranking, ads, comments, and search.

## Estimation

| Assumption | Value |
|---|---|
| Daily active users | 50 million |
| Posts per user per day | 0.5 |
| Average followers per poster | 300 |
| Feed loads per user per day | 10 |
| Post IDs kept per user's feed | 500 |

- **Posts:** 50 M × 0.5 = 25 M a day → 25 M ÷ 10⁵ = **250 per second**.
- **Feed reads:** 50 M × 10 = 500 M a day → **5,000 per second**, about 15,000 at peak.
- **Fanout on write:** 25 M posts × 300 followers = 7.5 B feed inserts a day → **75,000 per second**. Writing to feeds is the heaviest load in the system, far above the posts themselves.
- **Feed cache:** 50 M users × 500 IDs × 16 bytes (an 8-byte ID and an 8-byte score) = **400 GB** of data, roughly double with the cache's own overhead. It fits in memory on a cluster of cache servers, if only active users' feeds are kept.
- **Media:** images and videos dwarf everything else in bytes, so they go to object storage and are served by a CDN, never by the feed servers.

## API and data model

```http
POST /v1/posts                 {"text": "…", "media_ids": ["m_91"]}       → 201 {"post_id": …}
GET  /v1/feed?limit=20&cursor=1867265305239379968                       → 200 {"posts": […], "next_cursor": …}
POST /v1/users/{id}/follow
```

The cursor is the ID of the last post on the previous page: "posts older than this". An offset (`page=3`) would show duplicates or skip posts as new ones arrive at the top.

| Table or key | Fields | Notes |
|---|---|---|
| `posts` | post_id, author_id, text, media URLs, created_at | Sharded by post ID; post IDs are time-sortable ([unique ID generator](../02-building-blocks/unique-id-generator.md)) |
| `follows` | follower_id, followee_id, created_at | Indexed both ways: "who do I follow" and "who follows me" |
| `feed:{user_id}` | A sorted set of post IDs, newest first, capped at 500 | In the cache only; can be rebuilt from `posts` and `follows` |
| `users` | user_id, name, avatar URL | Cached; needed to show each post |
| Counters | likes, replies, followers per post or user | Kept apart from posts, because they change far more often |

## High-level design

![Posting writes the post and hands it to the fanout service, whose workers add the post ID to each follower's feed in the cache; reading a feed takes the IDs from the cache and fetches the posts and authors from their caches](diagrams/news-feed-architecture.drawio.svg)

Writing does the heavy work ahead of time, so reading is two cache calls.

**Publishing a post**

1. The client sends `POST /v1/posts`. The web servers check authentication and a [rate limit](../02-building-blocks/rate-limiter.md) on posting, which stops spam.
2. The post service saves the post in the database and the post cache. Media were uploaded earlier, straight to object storage.
3. The post service tells the fanout service: "post 1867… by user 42".
4. The fanout service reads user 42's followers from the follow graph, drops those who muted user 42, and puts batches of follower IDs on a queue.
5. Fanout workers add the post ID to each follower's `feed:{id}` in the cache and trim it to the newest 500.
6. Optionally, the [notification system](notification-system.md) tells some followers about the post.

**Reading the feed**

1. The client sends `GET /v1/feed`.
2. The feed service reads the newest post IDs from `feed:{user_id}`.
3. It fetches those posts and their authors from the post and user caches in batches (hydration), drops deleted posts, and adds the viewer's own data ("you liked this").
4. It returns the page and the cursor. Images and videos load from the CDN.

## Deep dives

### Fanout: on write, on read, or both

![Ordinary accounts' posts are pushed into followers' cached feeds when posted; celebrity accounts' posts stay in their own list and are merged into each follower's feed when it is read](diagrams/news-feed-fanout.drawio.svg)

Most posts are pushed; the few accounts with huge followings are pulled, so no single post triggers millions of writes.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Fanout on write (push) | When a post is made, add its ID to every follower's feed | Reads are one cache lookup; new posts appear at once | A post by an account with 20 million followers is 20 million writes; work is wasted on followers who never log in |
| Fanout on read (pull) | When a feed is read, fetch recent posts from every account followed and merge them | No wasted work; posting is cheap | Reads touch up to 5,000 accounts: slow, and heavy at 15,000 reads per second |
| Hybrid | Push for ordinary accounts; pull for accounts with more than, say, 100,000 followers, and merge at read time | Fast reads, and no write storms | Two paths to build and keep consistent |

**Choice:** hybrid. A follower's feed is their cached list, plus the latest posts of the few celebrities they follow, merged by post ID (which sorts by time). Pushing only to followers active in the last month also cuts the fanout work, and an inactive user's feed is rebuilt by pulling when they come back.

### Caching in layers

A feed page needs IDs, posts, authors, counts and the viewer's own actions. Each changes at a different rate, so each gets its own cache:

| Cache | Holds | Changes |
|---|---|---|
| Feed | Post IDs per user | On every post by someone they follow |
| Posts | Post content, with a hot tier for popular posts | Rarely (edits) |
| Users | Names and avatars | Rarely |
| Social graph | Who follows whom | On follow and unfollow |
| Counters | Likes, replies, follower counts | Constantly |
| Actions | Whether this viewer liked or replied | On the viewer's actions |

Storing only IDs in feeds keeps them small, and means an edited or deleted post is right everywhere at once: hydration reads the current post.

### Edits, deletes and unfollows

- **Edit:** update the post and its cache entry; feeds hold only the ID, so nothing else changes.
- **Delete:** mark the post deleted; hydration drops it. Removing its ID from millions of feeds isn't needed.
- **Unfollow:** stop future fanout at once. Old posts already in the feed are filtered out at read time, or left to age out.

### Storing the follow graph

The fanout service asks "who follows user 42?" on every post, and the feed asks "whom does this user follow?" for the celebrity merge. A `follows` table with an index on each column answers both. A graph database helps for questions several hops deep ("people your friends follow"), which this feed doesn't need. At very large scale the graph is sharded and cached, as Facebook does with its TAO store.

## Bottlenecks and trade-offs

- **What breaks first:** fanout for big accounts, as above, and the fanout queue's backlog during a spike. Watch the delay between a post and its arrival in feeds.
- **Cache memory:** feeds for inactive users are dropped and rebuilt on demand.
- **Hot posts:** a viral post is read by millions. Keep it in the hot tier of the post cache, replicated, and serve its media from the CDN.
- **At ten times the scale:** a lower celebrity threshold, more fanout workers, feeds cached only for recently active users, and feeds sharded across more cache servers by user ID ([consistent hashing](../02-building-blocks/consistent-hashing.md)).

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Followers or friends, order, media, follow limits, scale. Estimate reads, posts and fanout writes |
| 2. Propose a high-level design and get buy-in | 12 min | The publishing flow and the reading flow, feed cache of IDs, hydration, cursor pagination |
| 3. Deep dive | 23 min | Offer fanout first (push, pull, hybrid and the celebrity problem), then the cache layers, then edits and deletes |
| 4. Wrap up | 5 min | Fanout lag, cache memory, hot posts, scaling the cache and the graph |

## Follow-up questions

1. How would you add ranking instead of newest first?
2. A user follows 3 celebrities and 400 ordinary accounts. Walk through building their first page.
3. How do you rebuild a feed after the cache loses it?
4. Why are counters kept apart from posts?

<details>
<summary>Answers</summary>

1. Keep the same candidate set (the cached IDs plus celebrity posts), then score each candidate with a ranking service using features such as the author's closeness to the viewer, engagement and age, and sort by score. The cache still decides *which* posts are candidates; ranking only reorders them.
2. Read their cached feed (posts from the 400 ordinary accounts, pushed at write time), fetch the latest posts of the 3 celebrities from their own lists, merge both by post ID, take the newest 20, and hydrate them.
3. Pull: fetch recent posts from each account they follow, merge them by post ID, and write the newest 500 IDs back to the cache. It's slow once, then fast again.
4. A like changes a counter thousands of times on a popular post, while the post itself rarely changes. Keeping them apart avoids rewriting and re-caching the post on every like, and lets counters use a store built for fast increments.

</details>

## Self-check

1. Why does the feed cache hold post IDs rather than whole posts?
2. Using this page's numbers, why are fanout writes the heaviest load in the system?
3. What goes wrong with pure fanout on write when an account with 20 million followers posts?
4. Why use a cursor instead of a page number for paging through the feed?
5. A post is deleted. Why don't you need to remove it from every follower's feed?

<details>
<summary>Answers</summary>

1. IDs are small, so millions of feeds fit in memory, and the post's content is fetched fresh at read time, so edits and deletes show everywhere without touching the feeds.
2. Each of the 250 posts a second is copied into about 300 feeds, so 75,000 feed writes a second, against 5,000 feed reads and 250 post writes.
3. One post becomes 20 million cache writes. It takes a long time to reach every follower, it fills the fanout queue so ordinary users' posts wait behind it, and many of those followers won't even open the app.
4. New posts keep arriving at the top. With page numbers, a reader moving from page 1 to page 2 sees posts shift down and gets duplicates or misses some. A cursor ("older than this post ID") always continues exactly where the last page ended.
5. Feeds only hold IDs, and hydration looks up each post, sees it's deleted and drops it. The stale IDs age out as newer posts push them past the cap.

</details>

## Related

- [Caching basics](../../backend/04-caching/caching-basics.md): the cache patterns behind the feed, post and user caches.
- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): the queue between the fanout service and its workers.
- [Unique ID generator](../02-building-blocks/unique-id-generator.md): time-sortable post IDs used for ordering, merging and cursors.
- [Consistent hashing](../02-building-blocks/consistent-hashing.md): spreading feeds over cache servers.
- [Rate limiter](../02-building-blocks/rate-limiter.md): limiting posts per user against spam.
- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): the fanout arithmetic.
- [Notification system](notification-system.md): telling followers about new posts.
- [Chat system](chat-system.md): another fanout problem, where messages go to the members of a conversation.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 11: Design a news feed system.
- [TAO: Facebook's Distributed Data Store for the Social Graph (Bronson et al., USENIX ATC 2013)](https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson): how a social graph is stored, cached and read at very large scale.
