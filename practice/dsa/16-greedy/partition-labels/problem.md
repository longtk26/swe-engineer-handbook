---
title: Partition Labels
section: 16-greedy
level: Medium
core: false
pattern: Greedy last occurrence
leetcode: https://leetcode.com/problems/partition-labels/
---

# Partition Labels

## Problem

Cut the string `s` into as many pieces as possible so that every letter appears in **one piece only**. The pieces, read in order, must give back `s`. Return the lengths of the pieces, from left to right.

## Examples

1. Input: `s = "abcabdeffe"`
   Output: `[5, 1, 4]`
   The pieces are `"abcab"`, `"d"` and `"effe"`. The first piece can't end before the last `b`.

2. Input: `s = "abccbaxx"`
   Output: `[6, 2]`

## Constraints

- 1 ≤ length of `s` ≤ 500
- `s` holds lowercase English letters only.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
