---
title: Copy List With Random Pointer
section: 07-linked-list
level: Medium
core: false
pattern: Hash map from old node to new
leetcode: https://leetcode.com/problems/copy-list-with-random-pointer/
---

# Copy List With Random Pointer

## Problem

Each node of this linked list has a value, a `next` pointer, and a second pointer, `random`, that can point to any node of the same list or to nothing. Build a complete copy of the list made of brand-new nodes: each new node has the same value as its original, and its `next` and `random` point to the matching **new** nodes. No pointer in the copy may lead back into the original list. Return the first node of the copy.

The node type is `RandomListNode` (`val`, `next`, `random`).

## Examples

The tests write a list as `[value, index of the node random points to, or null]` for each node, from head to tail.

1. Input: `head = [[3, null], [5, 0], [8, 4], [2, 1], [9, 0]]`
   Output: `[[3, null], [5, 0], [8, 4], [2, 1], [9, 0]]`
   The copy has the same shape, but every node in it is new.

2. Input: `head = [[1, 0]]`
   Output: `[[1, 0]]`
   A node's `random` can point to itself.

3. Input: `head = []`
   Output: `[]`

## Testing

The tests call `copy_and_check` (`copyAndCheck` in TypeScript), a helper already in your stub. It runs your `copy_random_list` and fails the case if the copy reuses any node of the original, so returning `head` doesn't pass. Write `copy_random_list` and leave the helper as it is.

## Constraints

- 0 ≤ number of nodes ≤ 1000
- −10⁴ ≤ each value ≤ 10⁴
- `random` is null or points to a node in the list

## Follow-up

A hash map from each old node to its copy takes O(n) extra space. Can you do it with O(1) extra space, apart from the copy itself?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
