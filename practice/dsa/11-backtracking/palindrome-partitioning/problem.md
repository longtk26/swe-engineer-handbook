---
title: Palindrome Partitioning
section: 11-backtracking
level: Medium
core: false
pattern: Backtracking over cut positions
leetcode: https://leetcode.com/problems/palindrome-partitioning/
---

# Palindrome Partitioning

## Problem

You get a string `s`. Cut it into consecutive pieces so that every piece is a palindrome (it reads the same forwards and backwards; a single letter always does). Return every way to do this. Each way is the list of pieces from left to right, so the pieces keep their order; the ways themselves can be in any order.

## Examples

1. Input: `s = "noon"`
   Output: `[["n", "o", "o", "n"], ["n", "oo", "n"], ["noon"]]`
   `"no"` or `"oon"` can never be a piece, so any cut that makes one is not listed.

2. Input: `s = "xyz"`
   Output: `[["x", "y", "z"]]`
   No two neighbouring letters match, so only single letters work.

## Constraints

- 1 ≤ length of `s` ≤ 16
- `s` holds only lowercase English letters.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
