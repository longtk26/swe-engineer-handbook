---
title: Invert Binary Tree
section: 08-trees
level: Easy
core: true
pattern: DFS
leetcode: https://leetcode.com/problems/invert-binary-tree/
---

# Invert Binary Tree

## Problem

You get the root of a binary tree. Turn it into its mirror image: at every node, the left child and the right child trade places, all the way down. Return the root of the changed tree.

The node type is `TreeNode` (`val`, `left`, `right`).

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [7, 3, 10, 1, 5, null, 12]`
   Output: `[7, 10, 3, 12, null, 5, 1]`
   10 moves to the left of 7 and 3 to the right; below them, 12 now hangs on the left of 10, and 3's children swap too.

2. Input: `root = [4, 2, null, 1]`
   Output: `[4, null, 2, null, 1]`
   A path that went down to the left now goes down to the right.

3. Input: `root = []`
   Output: `[]`

## Constraints

- 0 ≤ number of nodes ≤ 2 × 10⁴
- −10⁵ ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
