---
title: LRU Cache
section: 07-linked-list
level: Medium
core: false
pattern: Hash map plus doubly linked list
leetcode: https://leetcode.com/problems/lru-cache/
---

# LRU Cache

## Problem

Build a class `LRUCache` that stores key-value pairs up to a fixed number of keys and, when it's full, throws out the key that was used **least recently**:

- `LRUCache(capacity)`: an empty cache that holds at most `capacity` keys.
- `get(key)`: the value stored for `key`, or −1 if it isn't there. A successful `get` counts as using the key.
- `put(key, value)`: store `value` for `key`, replacing any old value; this counts as using the key. If that makes the cache hold more than `capacity` keys, remove the one used longest ago.

Both `get` and `put` must take O(1) time on average.

## Examples

The tests write a run as the list of calls, their arguments, and what each returns (`null` for the constructor and `put`).

1. Input: `["LRUCache", "put", "put", "put", "get", "put", "get", "get", "put", "get", "get"]`, `[[3], [5, 50], [6, 60], [7, 70], [5], [8, 80], [6], [7], [9, 90], [5], [8]]`
   Output: `[null, null, null, null, 50, null, -1, 70, null, -1, 80]`
   Reading 5 makes it recent, so adding 8 throws out 6. Then reading 7 leaves 5 as the oldest, and adding 9 throws it out.

2. Input: `["LRUCache", "put", "put", "get", "put", "put", "get", "get"]`, `[[2], [1, 5], [1, 6], [1], [2, 7], [3, 8], [1], [2]]`
   Output: `[null, null, null, 6, null, null, -1, 7]`
   Putting key 1 twice replaces its value; it still counts as one key.

## Constraints

- 1 ≤ `capacity` ≤ 3000
- 0 ≤ each key ≤ 10⁴
- 0 ≤ each value ≤ 10⁵
- At most 2 × 10⁵ calls to `get` and `put`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
