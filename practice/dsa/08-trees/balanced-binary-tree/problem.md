---
title: Balanced Binary Tree
section: 08-trees
level: Easy
core: false
pattern: DFS returning height
leetcode: https://leetcode.com/problems/balanced-binary-tree/
---

# Balanced Binary Tree

## Problem

You get the root of a binary tree. Call it balanced when, at **every** node, the heights of the left and right subtrees differ by at most 1 (the height of a subtree is the number of nodes on its longest downward path; an empty one has height 0). Return whether the tree is balanced.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [8, 4, 12, 2, 6]`
   Output: `true`

2. Input: `root = [8, 4, 12, 2, 6, null, null, 1]`
   Output: `false`
   Under the root 8, the left subtree (4 → 2 → 1) has height 3 and the right subtree (just 12) has height 1.

3. Input: `root = [1, 2, 3, 4, null, null, 5, 6, null, null, 7]`
   Output: `false`
   Both subtrees of the root have height 3, but under node 2 the left side has height 2 and the right side is empty.

4. Input: `root = []`
   Output: `true`

## Constraints

- 0 ≤ number of nodes ≤ 3 × 10⁴
- −10⁵ ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
