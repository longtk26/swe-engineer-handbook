---
title: Validate Binary Search Tree
section: 08-trees
level: Medium
core: true
pattern: BST bounds passed down
leetcode: https://leetcode.com/problems/validate-binary-search-tree/
---

# Validate Binary Search Tree

## Problem

You get the root of a binary tree. Return whether it is a valid binary search tree: for every node, **all** the values in its left subtree are strictly smaller than the node's value, and **all** the values in its right subtree are strictly bigger. Equal values are not allowed anywhere.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [10, 5, 15, 3, 7, 12, 20]`
   Output: `true`

2. Input: `root = [10, 5, 15, 3, 12]`
   Output: `false`
   12 is a fine right child of 5, but it sits in the left subtree of 10 and is bigger than 10.

3. Input: `root = [2, 2, 2]`
   Output: `false`
   Equal values break the strict order.

4. Input: `root = [-2147483648, null, 2147483647]`
   Output: `true`
   Values can reach the 32-bit integer limits, so those limits can't serve as "no bound yet".

## Constraints

- 1 ≤ number of nodes ≤ 10⁴
- −2³¹ ≤ each value ≤ 2³¹ − 1

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
