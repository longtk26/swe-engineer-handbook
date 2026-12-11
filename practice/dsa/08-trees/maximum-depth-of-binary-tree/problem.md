---
title: Maximum Depth of Binary Tree
section: 08-trees
level: Easy
core: true
pattern: DFS returning height
leetcode: https://leetcode.com/problems/maximum-depth-of-binary-tree/
---

# Maximum Depth of Binary Tree

## Problem

You get the root of a binary tree. Return how many nodes lie on the longest path that starts at the root and goes down to a leaf (a node with no children). An empty tree has depth 0, and a lone root has depth 1.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [4, 2, 6, 1, null, null, 7, null, null, null, 8]`
   Output: `4`
   The longest path is 4 → 6 → 7 → 8. The path to 1 has only three nodes.

2. Input: `root = [9, null, 3]`
   Output: `2`

3. Input: `root = []`
   Output: `0`

## Constraints

- 0 ≤ number of nodes ≤ 5 × 10⁴
- −10⁵ ≤ each value ≤ 10⁵
- In the tests, the tree is at most 400 levels deep, so a recursive solution stays under Python's default recursion limit.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
