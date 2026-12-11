---
title: Insert Interval
section: 17-intervals
level: Medium
core: true
pattern: Merge intervals
leetcode: https://leetcode.com/problems/insert-interval/
---

# Insert Interval

## Problem

A calendar holds busy periods as `intervals`, a list of `[start, end]` pairs. The list is sorted by `start`, and no two periods in it overlap. A new busy period, `new_interval`, arrives. Add it so that the list is still sorted and has no overlaps: wherever the new period overlaps existing ones, replace all of them with one period that covers them together. Return the new list.

Both ends belong to a period, so two periods that only share an end point, such as `[1, 3]` and `[3, 6]`, count as overlapping and become `[1, 6]`. You may build a new list instead of changing `intervals`.

## Examples

1. Input: `intervals = [[0, 1], [3, 4], [5, 7], [9, 10], [12, 15]], new_interval = [4, 9]`
   Output: `[[0, 1], [3, 10], [12, 15]]`
   `[4, 9]` touches `[3, 4]` at 4, covers `[5, 7]` and touches `[9, 10]` at 9, so those three and the new period become `[3, 10]`.

2. Input: `intervals = [[2, 4], [7, 9]], new_interval = [5, 6]`
   Output: `[[2, 4], [5, 6], [7, 9]]`
   The new period fits in the gap without touching either neighbour.

3. Input: `intervals = [], new_interval = [3, 7]`
   Output: `[[3, 7]]`

## Constraints

- 0 ≤ number of intervals ≤ 10⁴
- 0 ≤ `start` ≤ `end` ≤ 10⁵, for every interval and for `new_interval`
- `intervals` is sorted by `start` and has no overlapping pair

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
