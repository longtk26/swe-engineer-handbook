---
title: Minimum Interval to Include Each Query
section: 17-intervals
level: Hard
core: false
pattern: Sort plus a min-heap
leetcode: https://leetcode.com/problems/minimum-interval-to-include-each-query/
---

# Minimum Interval to Include Each Query

## Problem

You get a list of `intervals`, each `[left, right]` with both ends included, so it holds `right - left + 1` whole numbers; call that its size. You also get a list of numbers, `queries`. For each query, find the smallest size among the intervals that contain it (`left ≤ query ≤ right`), or `-1` if no interval contains it. Return the answers in the same order as the queries.

## Examples

1. Input: `intervals = [[2, 5], [3, 4], [1, 9], [7, 7]], queries = [4, 7, 1, 10, 3]`
   Output: `[2, 1, 9, -1, 2]`
   4 lies in `[2, 5]` (size 4), `[3, 4]` (size 2) and `[1, 9]` (size 9): the smallest is 2. 7 lies in `[7, 7]`, of size 1. Only `[1, 9]` holds 1, and nothing holds 10.

2. Input: `intervals = [[5, 8], [1, 3]], queries = [4, 3, 8]`
   Output: `[-1, 3, 4]`
   4 falls in the gap between the two intervals.

3. Input: `intervals = [[1, 4], [3, 10]], queries = [9, 2, 9, 3]`
   Output: `[8, 4, 8, 4]`
   A query can repeat, and each copy gets its own answer.

## Constraints

- 1 ≤ number of intervals ≤ 10⁵
- 1 ≤ number of queries ≤ 10⁵
- 1 ≤ `left` ≤ `right` ≤ 10⁷
- 1 ≤ each query ≤ 10⁷

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
