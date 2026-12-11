---
title: Edit Distance
section: 15-2d-dynamic-programming
level: Medium
core: false
pattern: Two-sequence DP
leetcode: https://leetcode.com/problems/edit-distance/
---

# Edit Distance

## Problem

You want to turn the string `word1` into the string `word2`. One edit is one of:

- insert a character anywhere,
- delete a character,
- replace a character with a different one.

Return the smallest number of edits that does it.

## Examples

1. Input: `word1 = "love", word2 = "movie"`
   Output: `2`
   Replace `l` with `m` (`"move"`), then insert `i` before the `e` (`"movie"`).

2. Input: `word1 = "sunny", word2 = "snowy"`
   Output: `3`
   Delete `u` (`"snny"`), replace the second `n` with `o` (`"snoy"`), insert `w` (`"snowy"`).

3. Input: `word1 = "table", word2 = ""`
   Output: `5`
   Delete all five letters.

## Constraints

- 0 ≤ length of `word1`, `word2` ≤ 500
- Both hold only lowercase English letters.
- A top-down solution recurses up to `len(word1) + len(word2)` calls deep. In Python, raise the limit first: `sys.setrecursionlimit(10_000)`.

## Follow-up

Can you use memory for only one row of the table?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
