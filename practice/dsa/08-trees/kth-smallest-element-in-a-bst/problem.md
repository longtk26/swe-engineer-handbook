---
title: Kth Smallest Element in a BST
section: 08-trees
level: Medium
core: true
pattern: In-order traversal
leetcode: https://leetcode.com/problems/kth-smallest-element-in-a-bst/
---

# Kth Smallest Element in a BST

## Problem

You get the root of a binary search tree (smaller values on the left, bigger on the right, all different) and a number `k`, counted from 1. Return the `k`-th smallest value in the tree.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [8, 3, 12, 1, 5, 10, 14, null, 2]`, `k = 4`
   Output: `5`
   Sorted, the values are 1, 2, 3, 5, 8, 10, 12, 14; the fourth is 5.

2. Input: `root = [8, 3, 12, 1, 5, 10, 14, null, 2]`, `k = 1`
   Output: `1`

3. Input: `root = [42]`, `k = 1`
   Output: `42`

## Constraints

- 1 ≤ `k` ≤ number of nodes ≤ 10⁴
- −10⁴ ≤ each value ≤ 10⁴

## Follow-up

If nodes were inserted and deleted often and you had to answer this question after each change, what would you store in each node to answer it in O(height) time?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
