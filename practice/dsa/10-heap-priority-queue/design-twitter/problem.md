---
title: Design Twitter
section: 10-heap-priority-queue
level: Medium
core: false
pattern: K-way merge with a heap
leetcode: https://leetcode.com/problems/design-twitter/
---

# Design Twitter

## Problem

Build a tiny social network, the class `Twitter`, where users post short messages and read a feed:

- `Twitter()` starts with no users, posts or follows.
- `post_tweet(user_id, tweet_id)`: the user posts a tweet with the id `tweet_id`. Each call uses an id never used before.
- `get_news_feed(user_id)`: returns the ids of the 10 most recent tweets posted by the user or by anyone the user follows, newest first. If there are fewer than 10, return all of them. "Recent" means the order of the `post_tweet` calls, not the size of the id.
- `follow(follower_id, followee_id)`: the follower starts following the followee. Following someone already followed changes nothing.
- `unfollow(follower_id, followee_id)`: the follower stops following the followee. If they weren't following, nothing happens.

A user never follows or unfollows themselves. In TypeScript the methods are `postTweet` and `getNewsFeed`.

## Examples

1. Calls: `Twitter()`, `post_tweet(1, 101)`, `post_tweet(2, 202)`, `get_news_feed(1)`, `follow(1, 2)`, `get_news_feed(1)`, `unfollow(1, 2)`, `get_news_feed(1)`
   Results: `null`, `null`, `null`, `[101]`, `null`, `[202, 101]`, `null`, `[101]`
   User 1 sees user 2's tweet only while following them, and it comes first because it was posted later.

2. Calls: `Twitter()`, `follow(4, 5)`, `post_tweet(5, 900)`, `post_tweet(4, 5)`, `get_news_feed(4)`, `get_news_feed(5)`
   Results: `null`, `null`, `null`, `null`, `[5, 900]`, `[900]`
   Tweet 5 is newer than tweet 900, even though its id is smaller. User 5 doesn't follow user 4, so only sees their own tweet.

## Constraints

- 1 ≤ user ids ≤ 500
- 0 ≤ `tweet_id` ≤ 10⁴, and every tweet id is different
- At most 3 × 10⁴ calls in total

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
