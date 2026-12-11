---
title: Subsets II
section: 11-backtracking
level: Medium
core: false
pattern: Subsets, skip duplicates
leetcode: https://leetcode.com/problems/subsets-ii/
---

# Subsets II

## Problem

You get a list of integers that may contain repeated values. Return every different subset of it. Two subsets are the same when they hold the same values the same number of times, whichever positions those values came from, so each must appear only once. The subsets, and the values inside each one, can be in any order.

## Examples

1. Input: `nums = [3, 1, 3]`
   Output: `[[], [1], [3], [1, 3], [3, 3], [1, 3, 3]]`
   Keeping the first 3 or the second 3 gives the same subset `[3]`; it is listed once.

2. Input: `nums = [6, 6, 6]`
   Output: `[[], [6], [6, 6], [6, 6, 6]]`
   With three equal values, the only question is how many of them to keep.

## Constraints

- 1 ≤ length of `nums` ≤ 10
- −10 ≤ each value ≤ 10

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
