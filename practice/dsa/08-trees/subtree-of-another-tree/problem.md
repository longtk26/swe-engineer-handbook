---
title: Subtree of Another Tree
section: 08-trees
level: Easy
core: true
pattern: DFS with a same-tree check
leetcode: https://leetcode.com/problems/subtree-of-another-tree/
---

# Subtree of Another Tree

## Problem

You get the roots of two binary trees, `root` and `sub_root` (`subRoot` in TypeScript). Return whether some node of `root`, taken together with **everything** below it, is identical to `sub_root`: the same shape and the same values. The whole of `root` counts as one of its own subtrees.

## Examples

The tests write a tree in level order, with `null` for a missing child.

1. Input: `root = [10, 6, 15, 3, 8, null, 20]`, `sub_root = [6, 3, 8]`
   Output: `true`
   Node 6 of `root`, with its children 3 and 8, matches `sub_root` exactly.

2. Input: `root = [10, 6, 15, 3, 8, null, 20, null, null, 7]`, `sub_root = [6, 3, 8]`
   Output: `false`
   Node 8 now has a child 7, so the part under 6 has an extra node and no longer matches.

3. Input: `root = [4, 2, 9]`, `sub_root = [4]`
   Output: `false`
   The root holds 4, but it also has children, which `sub_root` doesn't.

## Constraints

- 1 ≤ number of nodes in `root` ≤ 2 × 10⁴
- 1 ≤ number of nodes in `sub_root` ≤ 1000
- −10⁴ ≤ each value ≤ 10⁴

## Follow-up

Checking every node with a same-tree comparison is O(m · n). Can you do it in O(m + n), for example by turning both trees into strings?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
