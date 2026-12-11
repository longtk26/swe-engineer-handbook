---
title: Longest Common Subsequence
section: 15-2d-dynamic-programming
level: Medium
core: true
pattern: Two-sequence DP
leetcode: https://leetcode.com/problems/longest-common-subsequence/
---

# Longest Common Subsequence

## Problem

A subsequence of a string is what is left after deleting any number of its characters (possibly none) without changing the order of the rest: `"ace"` is a subsequence of `"abcde"`, but `"eca"` is not. Given two strings `text1` and `text2`, return the length of the longest string that is a subsequence of both. Return `0` if they share no character.

## Examples

1. Input: `text1 = "stone", text2 = "longest"`
   Output: `3`
   `"one"` is in both, in order: at positions 2, 3 and 4 of `"stone"`, and 1, 2 and 4 of `"longest"` (counting from 0). No shared subsequence has 4 letters.

2. Input: `text1 = "river", text2 = "river"`
   Output: `5`

3. Input: `text1 = "cat", text2 = "dog"`
   Output: `0`
   No letter appears in both.

## Constraints

- 1 ≤ length of each string ≤ 1000
- Both strings hold only lowercase English letters.
- A top-down solution recurses up to `len(text1) + len(text2)` calls deep. In Python, raise the limit first: `sys.setrecursionlimit(10_000)`.

## Follow-up

Can you use memory for only one row of the table? How would you return the subsequence itself, not just its length?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
