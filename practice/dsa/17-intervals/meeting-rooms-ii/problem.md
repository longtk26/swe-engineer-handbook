---
title: Meeting Rooms II
section: 17-intervals
level: Medium
core: true
pattern: Min-heap of end times or sweep line
leetcode: https://leetcode.com/problems/meeting-rooms-ii/
free: https://www.lintcode.com/problem/919/
---

# Meeting Rooms II

## Problem

You get a list of meetings, each written `[start, end]`. Every meeting needs a room to itself for its whole length. Return the smallest number of rooms that lets every meeting take place. A room is free again at the `end` time of its meeting, so a meeting that starts at that exact time can use it.

LintCode's version passes `Interval` objects with `start` and `end` fields. Here each meeting is a plain `[start, end]` list.

## Examples

1. Input: `intervals = [[6, 9], [1, 4], [2, 6], [3, 5], [8, 11]]`
   Output: `3`
   From time 3 to 4, `[1, 4]`, `[2, 6]` and `[3, 5]` all run at once. Later meetings reuse rooms: `[6, 9]` starts as `[2, 6]` ends, and `[8, 11]` takes a room that has been free since 4 or 5.

2. Input: `intervals = [[4, 8], [1, 4], [8, 9]]`
   Output: `1`
   Each meeting starts exactly when the one before it ends, so one room serves all three.

3. Input: `intervals = []`
   Output: `0`

## Constraints

- 0 ≤ number of meetings ≤ 10⁴
- 0 ≤ `start` < `end` ≤ 10⁶

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
