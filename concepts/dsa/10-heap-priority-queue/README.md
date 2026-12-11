---
title: 10 Heap / Priority Queue
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 10 Heap / Priority Queue

A heap always gives you the smallest (or largest) item in O(1) and lets you add or remove one in O(log n). That makes it the tool for top-k questions, merging sorted streams, scheduling, and keeping a running median.

![A min-heap of 2, 4, 3, 9, 7, 8, 5 drawn as a tree, with each node's array index, and the same seven values stored in an array; arrows show that index 1's children are at indexes 3 and 4](diagrams/heap-as-array.drawio.svg)

The tree lives only in the index arithmetic: the children of index i sit at 2i + 1 and 2i + 2, and because every parent is smaller than or equal to its children, the smallest item is always at index 0.

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Heaps and priority queues](heaps-and-priority-queues.md) | 📝 draft | A tree in an array that keeps the smallest item on top |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Top k and two heaps](top-k-and-two-heaps.md) | 📝 draft | Keep only the k best items, or balance two heaps to track the middle |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/) | Easy | ● | Min-heap of size k | Keep a min-heap of the k largest so far: push each value and pop when the size passes k; the top is the answer. O(log k) per add | ⬜ todo |
| 2 | [Last Stone Weight](https://leetcode.com/problems/last-stone-weight/) | Easy |  | Max-heap | Max-heap of weights (negated in Python): pop the two heaviest, push back the difference when it isn't 0; the last weight left, or 0 | ⬜ todo |
| 3 | [K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) | Medium |  | Heap of size k | Max-heap of at most k points keyed by squared distance x² + y² (no square root needed); a closer point replaces the top. O(n log k) | ⬜ todo |
| 4 | [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) | Medium |  | Heap of size k or quickselect | Min-heap of size k, whose top is the answer: O(n log k). Or quickselect with a random pivot and a three-way split: O(n) on average | ⬜ todo |
| 5 | [Task Scheduler](https://leetcode.com/problems/task-scheduler/) | Medium |  | Max-heap plus a cooldown queue | Each unit, run the task with the most copies left (max-heap of counts) and park it in a queue until it may run again. Or count: with m copies of the most common task and t tasks tied at m, the answer is max(len(tasks), (m − 1)(n + 1) + t) | ⬜ todo |
| 6 | [Design Twitter](https://leetcode.com/problems/design-twitter/) | Medium |  | K-way merge with a heap | Store each user's tweets as (time, id) and a set of followees; the feed merges the newest tweet of the user and each followee in a heap and stops after 10 pops | ⬜ todo |
| 7 | [Find Median From Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Hard | ● | Two heaps | Max-heap for the lower half, min-heap for the upper half; add through the lower heap, move its top up, and move one back if the upper grows bigger. Median from the tops | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [09 Tries](../09-tries/): prefix trees for words and prefixes.

## After this section

- [11 Backtracking](../11-backtracking/): trying every choice, undoing it, and pruning dead ends.
