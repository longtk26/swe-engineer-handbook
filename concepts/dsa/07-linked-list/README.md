---
title: 07 Linked List
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 07 Linked List

A linked list trades fast access by index for cheap inserts and removals anywhere. Most problems come down to rewiring pointers without losing a node, and a few tricks do most of the work: a dummy head, reversal, and fast and slow pointers.

![Reversing 1 → 2 → 3 → 4 in place: at each step the current node's next pointer is turned to point back at the previous node, until the old tail is the new head](diagrams/reverse-linked-list.drawio.svg)

Each step saves the rest of the list, turns one pointer around, and moves forward: no node is copied and none is lost, so the reversal is O(n) time and O(1) extra space.

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Linked lists](linked-lists.md) | 📝 draft | How nodes link together, and how to rewire them safely |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Fast and slow pointers](fast-and-slow-pointers.md) | 📝 draft | Two pointers at different speeds to find cycles, middles and the nth node from the end |
| [Combining a hash map and a linked list](combining-a-hash-map-and-a-linked-list.md) | 📝 draft | A hash map for O(1) lookup plus a linked list for O(1) reordering |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) | Easy | ● | In-place reversal | Walk with prev, curr and a saved next: point curr back at prev, then move both forward; prev ends as the new head | ⬜ todo |
| 2 | [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) | Easy | ● | Dummy head, merge | A dummy head and a tail pointer: attach the smaller front node each step, then attach the leftover list in one go | ⬜ todo |
| 3 | [Reorder List](https://leetcode.com/problems/reorder-list/) | Medium | ● | Fast and slow pointers, reversal, merge | Find the middle with slow and fast, cut there, reverse the second half, then weave the two halves together one node each | ⬜ todo |
| 4 | [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) | Medium | ● | Two pointers with a gap | Start both at a dummy, move the lead n + 1 nodes ahead, then move both until the lead runs off the end; trail is just before the node to drop | ⬜ todo |
| 5 | [Copy List With Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/) | Medium |  | Hash map from old node to new | First pass: copy every node into a map old → new. Second pass: copy.next = map[old.next], copy.random = map[old.random] | ⬜ todo |
| 6 | [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) | Medium |  | Walk both lists with a carry | Add digit by digit from the front (the ones place) with a carry, treating a finished list as 0; keep going while either list or the carry is left | ⬜ todo |
| 7 | [Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) | Easy | ● | Fast and slow pointers | Slow moves one node, fast two; they meet only if there's a loop, and fast reaching null means there's none. O(1) space | ⬜ todo |
| 8 | [Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/) | Medium |  | Fast and slow pointers (Floyd) | Read i → nums[i] as a linked list from index 0; the duplicate is where the cycle starts, found with Floyd's two phases | ⬜ todo |
| 9 | [LRU Cache](https://leetcode.com/problems/lru-cache/) | Medium |  | Hash map plus doubly linked list | Map key → node in a doubly linked list with head and tail sentinels; move a node to the end on every use, evict the one after head | ⬜ todo |
| 10 | [Merge K Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) | Hard | ● | Min-heap or divide and conquer | Keep the k front nodes in a min-heap (or merge lists in pairs, round after round): O(N log k) for N nodes in total | ⬜ todo |
| 11 | [Reverse Nodes in K Group](https://leetcode.com/problems/reverse-nodes-in-k-group/) | Hard |  | In-place reversal in groups | Check k nodes remain, reverse those k, link the previous group's tail to the new front, and repeat from the group's old first node | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [06 Binary Search](../06-binary-search/): halving the search space on sorted data and on answers.

## After this section

- [08 Trees](../08-trees/): binary trees, binary search trees, and recursion over them.
