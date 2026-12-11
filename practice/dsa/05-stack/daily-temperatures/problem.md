---
title: Daily Temperatures
section: 05-stack
level: Medium
core: false
pattern: Monotonic stack
leetcode: https://leetcode.com/problems/daily-temperatures/
---

# Daily Temperatures

## Problem

You get a list of daily temperatures. For each day, return how many days you have to wait until a day that is strictly warmer. If no warmer day comes later, the answer for that day is `0`. Return the answers as a list of the same length.

## Examples

1. Input: `temperatures = [60, 58, 61, 59, 57, 64]`
   Output: `[2, 1, 3, 2, 1, 0]`
   Day 0 (60) waits two days for 61. Day 2 (61) waits three days for 64. Nothing is warmer than 64 afterwards.

2. Input: `temperatures = [70, 70, 70, 71]`
   Output: `[3, 2, 1, 0]`
   An equal temperature isn't warmer, so every 70 waits for the 71.

## Constraints

- 1 ≤ length of `temperatures` ≤ 10⁵
- 30 ≤ each temperature ≤ 100

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
