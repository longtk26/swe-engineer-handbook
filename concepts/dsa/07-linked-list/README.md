---
title: 07 Linked List
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 07 Linked List

A linked list trades fast access by index for cheap inserts and removals anywhere. Most problems come down to rewiring pointers without losing a node, and a few tricks do most of the work: a dummy head, reversal, and fast and slow pointers.

<!-- Section diagram: to be added. -->

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| Linked lists | ⬜ not-started | How nodes link together, and how to rewire them safely |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Fast and slow pointers | ⬜ not-started | Two pointers at different speeds to find cycles, middles and the nth node from the end |
| Combining a hash map and a linked list | ⬜ not-started | A hash map for O(1) lookup plus a linked list for O(1) reordering |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) | Easy | ● | In-place reversal |  | ⬜ todo |
| 2 | [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) | Easy | ● | Dummy head, merge |  | ⬜ todo |
| 3 | [Reorder List](https://leetcode.com/problems/reorder-list/) | Medium | ● | Fast and slow pointers, reversal, merge |  | ⬜ todo |
| 4 | [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) | Medium | ● | Two pointers with a gap |  | ⬜ todo |
| 5 | [Copy List With Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/) | Medium |  | Hash map from old node to new |  | ⬜ todo |
| 6 | [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) | Medium |  | Walk both lists with a carry |  | ⬜ todo |
| 7 | [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) | Easy | ● | Fast and slow pointers |  | ⬜ todo |
| 8 | [Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/) | Medium |  | Fast and slow pointers (Floyd) |  | ⬜ todo |
| 9 | [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium |  | Hash map plus doubly linked list |  | ⬜ todo |
| 10 | [Merge K Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) | Hard | ● | Min-heap or divide and conquer |  | ⬜ todo |
| 11 | [Reverse Nodes in K Group](https://leetcode.com/problems/reverse-nodes-in-k-group/) | Hard |  | In-place reversal in groups |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [06 Binary Search](../06-binary-search/): halving the search space on sorted data and on answers.

## After this section

- [08 Trees](../08-trees/): binary trees, binary search trees, and recursion over them.
