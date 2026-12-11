---
title: Course Schedule
section: 12-graphs
level: Medium
core: true
pattern: Topological sort, cycle detection
leetcode: https://leetcode.com/problems/course-schedule/
---

# Course Schedule

## Problem

There are `num_courses` courses, numbered from `0` to `num_courses - 1`. Each pair `[a, b]` in `prerequisites` says that course `b` must be finished before you can start course `a`. You take one course at a time. Return `true` if there is some order in which you can finish every course, and `false` if the rules make that impossible.

## Examples

1. Input: `num_courses = 4`, `prerequisites = [[1,0],[2,1],[3,1]]`
   Output: `true`
   Take 0, then 1, then 2 and 3 in either order.

2. Input: `num_courses = 3`, `prerequisites = [[0,1],[1,2],[2,0]]`
   Output: `false`
   0 needs 1, 1 needs 2, and 2 needs 0: none of the three can ever start.

3. Input: `num_courses = 2`, `prerequisites = [[0,0]]`
   Output: `false`
   Course 0 lists itself as its own prerequisite.

## Constraints

- 1 ≤ `num_courses` ≤ 2000
- 0 ≤ number of pairs ≤ 5000
- Each pair is `[a, b]` with 0 ≤ a, b < `num_courses`; no pair appears twice.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
