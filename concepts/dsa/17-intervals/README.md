---
title: 17 Intervals
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 17 Intervals

Interval problems almost always start by sorting, by start or by end. After that, one pass merges overlaps, inserts a new range or counts how many overlap at once, sometimes with a heap of end times.

<!-- Section diagram: to be added. -->

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Interval problems | ⬜ not-started | Sort first, then one pass decides how each interval meets the last one |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Insert Interval](https://leetcode.com/problems/insert-interval/) | Medium | ● | Merge intervals |  | ⬜ todo |
| 2 | [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | ● | Sort by start, merge |  | ⬜ todo |
| 3 | [Non Overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) | Medium | ● | Greedy by end time |  | ⬜ todo |
| 4 | [Meeting Rooms](https://leetcode.com/problems/meeting-rooms/) ([free version](https://www.lintcode.com/problem/920/)) | Easy | ● | Sort, check overlaps |  | ⬜ todo |
| 5 | [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) ([free version](https://www.lintcode.com/problem/919/)) | Medium | ● | Min-heap of end times or sweep line |  | ⬜ todo |
| 6 | [Minimum Interval to Include Each Query](https://leetcode.com/problems/minimum-interval-to-include-each-query/) | Hard |  | Sort plus a min-heap |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [16 Greedy](../16-greedy/): taking the best local choice, and proving it is safe.

## After this section

- [18 Math & Geometry](../18-math-and-geometry/): matrix tricks and the bits of math interviews use.
