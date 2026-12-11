---
title: Course Schedule II
section: 12-graphs
level: Medium
core: false
pattern: Topological sort
leetcode: https://leetcode.com/problems/course-schedule-ii/
---

# Course Schedule II

## Problem

There are `num_courses` courses, numbered from `0` to `num_courses - 1`. Each pair `[a, b]` in `prerequisites` says that course `b` must be finished before course `a` can start. Return an order in which you can take **all** the courses, one at a time, so that every course comes after all of its prerequisites. When several orders work, return any of them. When no order works, return an empty list.

## Examples

1. Input: `num_courses = 4`, `prerequisites = [[1,0],[2,0],[3,1],[3,2]]`
   Output: `[0,1,2,3]` or `[0,2,1,3]`
   Course 0 comes first, and 3 needs both 1 and 2.

2. Input: `num_courses = 2`, `prerequisites = [[0,1],[1,0]]`
   Output: `[]`
   Each course waits for the other.

3. Input: `num_courses = 3`, `prerequisites = []`
   Output: any order of `0`, `1` and `2`

## Constraints

- 1 ≤ `num_courses` ≤ 2000
- 0 ≤ number of pairs ≤ `num_courses` × (`num_courses` − 1)
- Each pair is `[a, b]` with 0 ≤ a, b < `num_courses` and a ≠ b; no pair appears twice.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
