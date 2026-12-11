---
title: Count Good Nodes in Binary Tree
section: 08-trees
level: Medium
core: false
pattern: DFS passing the maximum down
leetcode: https://leetcode.com/problems/count-good-nodes-in-binary-tree/
---

# Count Good Nodes in Binary Tree

## Problem

You get the root of a binary tree. A node is **good** when no node on the path from the root down to it (the root and the node included) holds a bigger value. Return how many good nodes the tree has. The root is always good.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [5, 3, 7, 6, 2, null, 9, 8]`
   Output: `5`
   The good nodes are 5, 7, 9, 6 (the path 5 → 3 → 6 has nothing bigger than 6) and 8 (below 6). 3 and 2 are smaller than the 5 above them.

2. Input: `root = [9, 8, null, 7, null, 6]`
   Output: `1`
   Every value is smaller than the root.

3. Input: `root = [2, 2, 2, 2, null, 2]`
   Output: `5`
   A node equal to the biggest value above it still counts.

## Constraints

- 1 ≤ number of nodes ≤ 10⁵
- −10⁵ ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
