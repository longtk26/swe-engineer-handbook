---
title: Binary Tree Maximum Path Sum
section: 08-trees
level: Hard
core: true
pattern: DFS returning a value up, global best
leetcode: https://leetcode.com/problems/binary-tree-maximum-path-sum/
---

# Binary Tree Maximum Path Sum

## Problem

You get the root of a binary tree whose values can be negative. A path is a sequence of at least one node where each pair of neighbours is joined by a parent–child link and no node appears twice. It can start and end anywhere, and it doesn't have to pass through the root. Return the largest sum of values along any path.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [2, -6, 4, 7, 1, -3, 5]`
   Output: `12`
   The path 7 → −6 → 2 → 4 → 5 sums to 12. Crossing −6 is worth it, because 7 on the other side more than makes up for it.

2. Input: `root = [-4, -2, -7]`
   Output: `-2`
   Every value is negative, so the best path is the single largest node.

3. Input: `root = [1, -10, 2, 6, 6]`
   Output: `6`
   The two 6s are both children of −10; any path joining them, or reaching the root, loses more than it gains.

## Constraints

- 1 ≤ number of nodes ≤ 3 × 10⁴
- −10⁵ ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
