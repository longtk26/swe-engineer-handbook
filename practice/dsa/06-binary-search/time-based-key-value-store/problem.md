---
title: Time Based Key Value Store
section: 06-binary-search
level: Medium
core: false
pattern: Binary search on timestamps
leetcode: https://leetcode.com/problems/time-based-key-value-store/
---

# Time Based Key Value Store

## Problem

Build a class `TimeMap` that remembers every version of each key:

- `TimeMap()` starts empty.
- `set(key, value, timestamp)` records that `key` held `value` from `timestamp` on. Older versions are kept.
- `get(key, timestamp)` returns the value `key` held at time `timestamp`: the value of the latest `set` for that key whose timestamp is at or before `timestamp`. If there is none (the key was never set, or only later), return the empty string `""`.

The timestamps passed to `set` grow strictly from one call to the next.

## Examples

1. Calls: `TimeMap()`, `set("color", "red", 2)`, `get("color", 1)`, `get("color", 3)`, `set("color", "blue", 6)`, `get("color", 6)`, `get("color", 5)`
   Results: `null, null, "", "red", null, "blue", "red"`
   At time 1 nothing was stored yet. At time 5 the key still held `"red"`; `"blue"` starts at 6.

2. Calls: `TimeMap()`, `set("a", "x", 1)`, `set("b", "y", 3)`, `get("b", 2)`, `get("c", 10)`
   Results: `null, null, null, "", ""`
   `"b"` only exists from time 3, and `"c"` was never set.

## Constraints

- Keys and values are 1 to 100 lowercase letters and digits
- 1 ≤ `timestamp` ≤ 10⁷
- The timestamps of `set` calls are strictly increasing
- At most 2 × 10⁵ calls to `set` and `get` in total

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
