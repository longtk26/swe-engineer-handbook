---
title: Non Overlapping Intervals
section: 17-intervals
level: Medium
core: true
pattern: Greedy by end time
leetcode: https://leetcode.com/problems/non-overlapping-intervals/
---

# Non Overlapping Intervals

## Problem

You get a list of `[start, end]` intervals, with `start < end`. Return the smallest number of intervals you must delete so that no two of the remaining ones overlap. Here an interval ends just before its `end` point, so two intervals that only meet at an end, such as `[1, 2]` and `[2, 3]`, do **not** overlap.

## Examples

1. Input: `intervals = [[1, 4], [2, 3], [3, 5], [6, 7]]`
   Output: `1`
   Delete `[1, 4]`. `[2, 3]`, `[3, 5]` and `[6, 7]` only touch or stay apart.

2. Input: `intervals = [[0, 10], [1, 2], [3, 4], [5, 6]]`
   Output: `1`
   Deleting the one long interval saves the three short ones. Keeping `[0, 10]` because it starts first would cost three deletions.

3. Input: `intervals = [[1, 2], [2, 3], [3, 4]]`
   Output: `0`
   The intervals only meet at their ends.

## Constraints

- 1 ≤ number of intervals ≤ 10⁵
- −5 · 10⁴ ≤ `start` < `end` ≤ 5 · 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
