---
title: 10 Heap / Priority Queue
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 10 Heap / Priority Queue

A heap always gives you the smallest (or largest) item in O(1) and lets you add or remove one in O(log n). That makes it the tool for top-k questions, merging sorted streams, scheduling, and keeping a running median.

<!-- Section diagram: to be added. -->

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| Heaps and priority queues | ⬜ not-started | A tree in an array that keeps the smallest item on top |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Top k and two heaps | ⬜ not-started | Keep only the k best items, or balance two heaps to track the middle |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/) | Easy | ● | Min-heap of size k |  | ⬜ todo |
| 2 | [Last Stone Weight](https://leetcode.com/problems/last-stone-weight/) | Easy |  | Max-heap |  | ⬜ todo |
| 3 | [K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) | Medium |  | Heap of size k |  | ⬜ todo |
| 4 | [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Medium |  | Heap of size k or quickselect |  | ⬜ todo |
| 5 | [Task Scheduler](https://leetcode.com/problems/task-scheduler/) | Medium |  | Max-heap plus a cooldown queue |  | ⬜ todo |
| 6 | [Design Twitter](https://leetcode.com/problems/design-twitter/) | Medium |  | K-way merge with a heap |  | ⬜ todo |
| 7 | [Find Median From Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | ● | Two heaps |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [09 Tries](../09-tries/): prefix trees for words and prefixes.

## After this section

- [11 Backtracking](../11-backtracking/): trying every choice, undoing it, and pruning dead ends.
