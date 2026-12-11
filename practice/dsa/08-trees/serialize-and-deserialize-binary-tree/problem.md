---
title: Serialize and Deserialize Binary Tree
section: 08-trees
level: Hard
core: true
pattern: Pre-order with null markers
leetcode: https://leetcode.com/problems/serialize-and-deserialize-binary-tree/
---

# Serialize and Deserialize Binary Tree

## Problem

Write two functions. `serialize(root)` turns a binary tree into a string. `deserialize(data)` takes a string made by `serialize` and builds the same tree again, out of new nodes: the same shape and the same value in every position. Any string format works, as long as the round trip gives back the tree.

## Examples

The tests write a tree in level order, with `null` for a missing child. Each case serializes the tree, deserializes the string, and compares the result with the input.

1. Input: `root = [9, -4, 15, null, 7, 11, null, -20]`
   Output: `[9, -4, 15, null, 7, 11, null, -20]`

2. Input: `root = []`
   Output: `[]`
   An empty tree must survive the round trip too.

3. Input: `root = [12, 12, 12, null, 12]`
   Output: `[12, 12, 12, null, 12]`
   With repeated values, only the markers for missing children tell the shapes apart.

## Testing

The tests call `roundtrip`, a helper already in your stub. It calls your `serialize`, checks that it returned a string, calls your `deserialize` on that string, and fails the case if the rebuilt tree reuses any node of the original. Write `serialize` and `deserialize` and leave the helper as it is.

## Constraints

- 0 ≤ number of nodes ≤ 10⁴
- −10⁴ ≤ each value ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
