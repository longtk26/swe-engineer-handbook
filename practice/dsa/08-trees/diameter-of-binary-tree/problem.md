---
title: Diameter of Binary Tree
section: 08-trees
level: Easy
core: false
pattern: DFS returning height, global best
leetcode: https://leetcode.com/problems/diameter-of-binary-tree/
---

# Diameter of Binary Tree

## Problem

You get the root of a binary tree. A path joins two nodes by walking along parent–child links, never visiting a node twice. Its length is the number of links (edges) it uses. Return the length of the longest path between any two nodes of the tree. The path doesn't have to pass through the root.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8]`
   Output: `6`
   The longest path is 7 → 5 → 3 → 2 → 4 → 6 → 8. It turns at node 2 and never reaches the root.

2. Input: `root = [4, 2, 6, 1, 3, 5, 7]`
   Output: `4`
   For example 1 → 2 → 4 → 6 → 7.

3. Input: `root = [7]`
   Output: `0`
   A single node has no edges.

## Constraints

- 1 ≤ number of nodes ≤ 3 × 10⁴
- −10⁵ ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
