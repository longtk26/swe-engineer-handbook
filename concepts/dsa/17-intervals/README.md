---
title: 17 Intervals
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 17 Intervals

Interval problems almost always start by sorting, by start or by end. After that, one pass merges overlaps, inserts a new range or counts how many overlap at once, sometimes with a heap of end times.

![Six intervals sorted by start, [1, 5], [2, 3], [5, 7], [9, 11], [10, 13] and [15, 17], drawn as bars on a number line, and below them the merged result [1, 7], [9, 13] and [15, 17]](diagrams/merge-intervals.drawio.svg)

Once the intervals are sorted by start, each one only has to be compared with the last merged group: it either overlaps it and stretches its end, or starts after it and opens a new group.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Interval problems](interval-problems.md) | 📝 draft | Sort first, then one pass decides how each interval meets the last one |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Insert Interval](https://leetcode.com/problems/insert-interval/) | Medium | ● | Merge intervals | Copy the intervals that end before the new one starts, absorb those that start by its end (smallest start, largest end), copy the rest. O(n), no sort | ⬜ todo |
| 2 | [Merge Intervals](https://leetcode.com/problems/merge-intervals/) | Medium | ● | Sort by start, merge | Sort by start; an interval that starts at or before the last group's end stretches that end to the larger of the two, otherwise it opens a new group | ⬜ todo |
| 3 | [Non Overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) | Medium | ● | Greedy by end time | Sort by end and keep each interval that starts at or after the last kept end; touching is fine. The answer is n minus the number kept | ⬜ todo |
| 4 | [Meeting Rooms](https://leetcode.com/problems/meeting-rooms/) ([free version](https://www.lintcode.com/problem/920/)) | Easy | ● | Sort, check overlaps | Sort by start; a meeting that starts before the previous one ends is a clash. Checking neighbours is enough | ⬜ todo |
| 5 | [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) ([free version](https://www.lintcode.com/problem/919/)) | Medium | ● | Min-heap of end times or sweep line | Sort by start; a min-heap holds one end time per room: reuse the top if it ends by the new start, else open a room. The heap's size is the answer. Or sweep +1/−1 events with ends first on ties | ⬜ todo |
| 6 | [Minimum Interval to Include Each Query](https://leetcode.com/problems/minimum-interval-to-include-each-query/) | Hard |  | Sort plus a min-heap | Sort intervals by start and queries by value, keeping their indexes; push intervals that start by the query into a min-heap of (size, end), pop tops that ended before it; the top's size is the answer | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [16 Greedy](../16-greedy/): taking the best local choice, and proving it is safe.

## After this section

- [18 Math & Geometry](../18-math-and-geometry/): matrix tricks and the bits of math interviews use.
