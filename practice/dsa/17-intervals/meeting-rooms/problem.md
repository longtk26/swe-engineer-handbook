---
title: Meeting Rooms
section: 17-intervals
level: Easy
core: true
pattern: Sort, check overlaps
leetcode: https://leetcode.com/problems/meeting-rooms/
free: https://www.lintcode.com/problem/920/
---

# Meeting Rooms

## Problem

One person has a list of meetings, each written `[start, end]`. Return `true` if they can go to every meeting, which means no two meetings overlap, and `false` otherwise. A meeting is over at its `end` time, so a meeting that starts exactly when another ends doesn't clash with it: `[2, 5]` and `[5, 8]` are fine.

LintCode's version passes `Interval` objects with `start` and `end` fields. Here each meeting is a plain `[start, end]` list.

## Examples

1. Input: `intervals = [[13, 15], [9, 11], [11, 13]]`
   Output: `true`
   In time order the meetings run 9–11, 11–13 and 13–15, each starting as the one before ends.

2. Input: `intervals = [[2, 6], [8, 9], [5, 7]]`
   Output: `false`
   `[5, 7]` starts before `[2, 6]` is over.

3. Input: `intervals = []`
   Output: `true`
   With no meetings, there's nothing to clash.

## Constraints

- 0 ≤ number of meetings ≤ 10⁴
- 0 ≤ `start` < `end` ≤ 10⁶

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
