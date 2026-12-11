---
title: Distinct Subsequences
section: 15-2d-dynamic-programming
level: Hard
core: false
pattern: Two-sequence DP
leetcode: https://leetcode.com/problems/distinct-subsequences/
---

# Distinct Subsequences

## Problem

You get two strings, `s` and `t`. Count the ways to pick characters of `s`, keeping their order, so that they spell exactly `t`. Two ways are different if they use a different set of positions in `s`, even when they spell the same thing.

## Examples

1. Input: `s = "bananas", t = "ban"`
   Output: `3`
   Counting positions from 0: `b` at 0 with `a` at 1 and `n` at 2; `b` at 0, `a` at 1, `n` at 4; `b` at 0, `a` at 3, `n` at 4. The `a` at 5 has no `n` after it.

2. Input: `s = "aaa", t = "aa"`
   Output: `3`
   Positions 0 and 1, 0 and 2, or 1 and 2.

3. Input: `s = "abc", t = "abcd"`
   Output: `0`
   `t` is longer than `s`.

## Constraints

- 1 ≤ length of `s`, `t` ≤ 1000
- Both hold only English letters.
- The answer fits in a 32-bit signed integer.
- A top-down solution recurses up to `len(s)` calls deep. In Python, raise the limit first: `sys.setrecursionlimit(10_000)`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
