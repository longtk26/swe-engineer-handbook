---
title: Longest Repeating Character Replacement
section: 04-sliding-window
level: Medium
core: true
pattern: Variable-size window with counts
leetcode: https://leetcode.com/problems/longest-repeating-character-replacement/
---

# Longest Repeating Character Replacement

## Problem

You get a string of uppercase English letters and a number `k`. You may change at most `k` characters, each into any uppercase letter. Return the length of the longest run of one repeated letter you can end up with.

## Examples

1. Input: `s = "BAAAB"`, `k = 1`
   Output: `4`
   Change the first `B` to `A` to get `"AAAAB"`, which has a run of four `A`s.

2. Input: `s = "ABCABC"`, `k = 2`
   Output: `4`
   In `"ABCA"`, change `B` and `C` to `A`. Any five characters in a row hold at most two of the same letter, so they would need three changes.

## Constraints

- 1 ≤ length of `s` ≤ 10⁵
- `s` holds uppercase English letters only.
- 0 ≤ `k` ≤ length of `s`

## Follow-up

For a window, how do you tell in O(1) whether `k` changes are enough to make it all one letter?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
