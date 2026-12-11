---
title: Lowest Common Ancestor of a Binary Search Tree
section: 08-trees
level: Medium
core: true
pattern: BST property
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/
---

# Lowest Common Ancestor of a Binary Search Tree

## Problem

You get the root of a binary search tree (every value in a node's left subtree is smaller than the node's value, every value in its right subtree is bigger, and all values are different) and two different nodes of that tree, `p` and `q`. Return their lowest common ancestor: the deepest node that has both `p` and `q` somewhere below it or is one of them. A node counts as its own ancestor, so if `p` sits above `q`, the answer is `p`.

## Examples

The tests write a tree in level order, with `null` for a missing child, and give `p` and `q` by their values.

All three use the tree `root = [20, 10, 30, 5, 15, 25, 35, null, null, 12, 18]`.

1. Input: `p = 12`, `q = 18`
   Output: `15`
   12 and 18 are the two children of 15.

2. Input: `p = 5`, `q = 18`
   Output: `10`
   5 is on the left of 10 and 18 is on its right (below 15).

3. Input: `p = 10`, `q = 12`
   Output: `10`
   12 is below 10, and 10 is its own ancestor.

## Testing

The tests call `build_and_find` (`buildAndFind` in TypeScript), a helper already in your stub. It builds the tree, finds the nodes that hold the values `p` and `q`, calls your `lowest_common_ancestor` with them, and checks the value of the node you return. Write `lowest_common_ancestor` and leave the helper as it is.

## Constraints

- 2 ≤ number of nodes ≤ 10⁵
- −10⁹ ≤ each value ≤ 10⁹, all different
- `p` and `q` are different and both are in the tree

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
