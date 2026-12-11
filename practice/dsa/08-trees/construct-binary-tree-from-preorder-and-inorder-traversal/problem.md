---
title: Construct Binary Tree from Preorder and Inorder Traversal
section: 08-trees
level: Medium
core: true
pattern: Traversal orders
leetcode: https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/
---

# Construct Binary Tree from Preorder and Inorder Traversal

## Problem

A binary tree with all-different values was walked twice. `preorder` lists its values in pre-order (a node, then its left subtree, then its right subtree). `inorder` lists them in in-order (the left subtree, then the node, then the right subtree). Rebuild the tree from the two lists and return its root.

## Examples

The tests write the returned tree in level order, with `null` for a missing child.

1. Input: `preorder = [6, 2, 1, 4, 9, 8]`, `inorder = [1, 2, 4, 6, 8, 9]`
   Output: `[6, 2, 9, 1, 4, 8]`
   6 comes first in pre-order, so it is the root. In in-order, 1, 2, 4 come before 6 (the left subtree) and 8, 9 after it (the right subtree).

2. Input: `preorder = [3, 2, 1]`, `inorder = [1, 2, 3]`
   Output: `[3, 2, null, 1]`
   Each node is the left child of the one before it.

3. Input: `preorder = [-7]`, `inorder = [-7]`
   Output: `[-7]`

## Constraints

- 1 ≤ length of `preorder` = length of `inorder` ≤ 3000
- −3000 ≤ each value ≤ 3000, all different
- Both lists come from the same tree

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
