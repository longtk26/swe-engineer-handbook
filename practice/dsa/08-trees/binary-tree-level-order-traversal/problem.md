---
title: Binary Tree Level Order Traversal
section: 08-trees
level: Medium
core: true
pattern: BFS by level
leetcode: https://leetcode.com/problems/binary-tree-level-order-traversal/
---

# Binary Tree Level Order Traversal

## Problem

You get the root of a binary tree. Group its values by depth: one list for the root, one for the nodes one step below it, and so on. Inside each list, the values go from left to right. Return the lists from the top level down.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [1, 2, 3, 4, null, 5, 6, null, 7]`
   Output: `[[1], [2, 3], [4, 5, 6], [7]]`
   7 is the right child of 4, the only node on the fourth level.

2. Input: `root = [8]`
   Output: `[[8]]`

3. Input: `root = []`
   Output: `[]`

## Constraints

- 0 ≤ number of nodes ≤ 10⁴
- −10⁴ ≤ each value ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
