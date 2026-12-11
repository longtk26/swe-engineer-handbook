---
title: Same Tree
section: 08-trees
level: Easy
core: true
pattern: DFS on two trees
leetcode: https://leetcode.com/problems/same-tree/
---

# Same Tree

## Problem

You get the roots of two binary trees, `p` and `q`. Return whether they are identical: the same shape, with the same value in every matching position.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `p = [3, 1, 8, null, 2]`, `q = [3, 1, 8, null, 2]`
   Output: `true`

2. Input: `p = [3, 1, 8, null, 2]`, `q = [3, 1, 8, 2]`
   Output: `false`
   Both hold the same four values, but 2 is the right child of 1 in `p` and the left child in `q`.

3. Input: `p = [6, 2]`, `q = [6, 3]`
   Output: `false`

4. Input: `p = []`, `q = []`
   Output: `true`

## Constraints

- 0 ≤ number of nodes in each tree ≤ 2 × 10⁴
- −10⁵ ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
