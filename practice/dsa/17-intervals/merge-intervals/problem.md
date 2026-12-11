---
title: Merge Intervals
section: 17-intervals
level: Medium
core: true
pattern: Sort by start, merge
leetcode: https://leetcode.com/problems/merge-intervals/
---

# Merge Intervals

## Problem

You get a list of `[start, end]` ranges in no particular order. Combine every group of ranges that overlap into a single range covering the whole group, and return the combined ranges. Two ranges overlap when they share at least one point, so `[2, 4]` and `[4, 7]` overlap and become `[2, 7]`. The ranges in the answer may come in any order.

## Examples

1. Input: `intervals = [[4, 6], [1, 4], [9, 12], [2, 3], [8, 10], [14, 15]]`
   Output: `[[1, 6], [8, 12], [14, 15]]`
   `[2, 3]` sits inside `[1, 4]`, and `[4, 6]` touches `[1, 4]` at 4, so the three become `[1, 6]`. `[8, 10]` and `[9, 12]` overlap. `[14, 15]` stays alone.

2. Input: `intervals = [[5, 7], [1, 2]]`
   Output: `[[1, 2], [5, 7]]`
   Nothing overlaps, so the ranges come back unchanged.

3. Input: `intervals = [[1, 10], [2, 3], [4, 5], [6, 7]]`
   Output: `[[1, 10]]`
   The three short ranges don't overlap each other, but all of them sit inside `[1, 10]`.

## Constraints

- 1 ≤ number of intervals ≤ 10⁴
- 0 ≤ `start` ≤ `end` ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
