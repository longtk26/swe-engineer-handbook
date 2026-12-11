---
title: Palindromic Substrings
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: Expand around the centre
leetcode: https://leetcode.com/problems/palindromic-substrings/
---

# Palindromic Substrings

## Problem

Given a string `s`, count how many of its substrings (runs of characters next to each other) read the same forwards and backwards. Substrings at different positions count separately, even when they hold the same letters.

## Examples

1. Input: `s = "abba"`
   Output: `6`
   The four single letters, `"bb"` and `"abba"`.

2. Input: `s = "racecar"`
   Output: `10`
   The seven single letters, `"cec"`, `"aceca"` and `"racecar"`.

## Constraints

- 1 ≤ length of `s` ≤ 1000
- `s` holds only lowercase English letters.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
