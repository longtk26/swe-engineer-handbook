---
title: Combination Sum II
section: 11-backtracking
level: Medium
core: false
pattern: Combinations, skip duplicates
leetcode: https://leetcode.com/problems/combination-sum-ii/
---

# Combination Sum II

## Problem

You get a list of positive integers, `candidates`, which may contain repeated values, and a positive `target`. Return every different combination of candidates that adds up to `target`, where each position in the list can be used at most once. Two combinations are the same when they hold the same values the same number of times, so each must appear only once. The combinations, and the values inside each one, can be in any order.

## Examples

1. Input: `candidates = [4, 3, 1, 3, 6, 2]`, `target = 7`
   Output: `[[1, 6], [3, 4], [1, 2, 4], [1, 3, 3]]`
   `[3, 4]` can be built with either 3, but it is listed once. `[1, 3, 3]` uses both 3s, which is allowed because they are two different positions.

2. Input: `candidates = [5, 5, 5, 2]`, `target = 10`
   Output: `[[5, 5]]`

## Constraints

- 1 ≤ length of `candidates` ≤ 100
- 1 ≤ each candidate ≤ 50
- 1 ≤ `target` ≤ 30

## Follow-up

Building every combination and removing repeats at the end with a set is far too slow when a value repeats many times: thirty 1s already have more than a billion subsets. How do you avoid making a repeat in the first place?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
