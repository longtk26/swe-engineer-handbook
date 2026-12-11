---
title: Binary Tree Right Side View
section: 08-trees
level: Medium
core: false
pattern: BFS by level
leetcode: https://leetcode.com/problems/binary-tree-right-side-view/
---

# Binary Tree Right Side View

## Problem

You get the root of a binary tree. Picture standing to its right and looking at it: on each level you see only the node furthest to the right. Return the values you see, from the top level down.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [10, 4, 12, 2, 6, null, null, null, null, 5]`
   Output: `[10, 12, 6, 5]`
   12 has no children, so on the third and fourth levels the visible nodes, 6 and 5, are in the left half of the tree.

2. Input: `root = [1, 2, 3, null, 4]`
   Output: `[1, 3, 4]`

3. Input: `root = []`
   Output: `[]`

## Constraints

- 0 ≤ number of nodes ≤ 10⁴
- −10⁴ ≤ each value ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
