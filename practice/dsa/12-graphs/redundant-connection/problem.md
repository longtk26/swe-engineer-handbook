---
title: Redundant Connection
section: 12-graphs
level: Medium
core: false
pattern: Union-find
leetcode: https://leetcode.com/problems/redundant-connection/
---

# Redundant Connection

## Problem

A tree with `n` nodes, labelled `1` to `n`, got one extra edge, so now it has `n` edges and exactly one cycle. You get the edges as a list of pairs `[a, b]` (with `a < b`) in some order. Return the edge you can remove so that what's left is a tree again: connected, with no cycle. Several edges of the cycle would work; return the one that appears **last** in the input.

## Examples

1. Input: `edges = [[1,2],[2,3],[3,4],[1,4],[1,5]]`
   Output: `[1,4]`
   The cycle is 1 – 2 – 3 – 4 – 1. Any of its four edges could go, and `[1,4]` comes last in the list among them.

2. Input: `edges = [[1,2],[1,3],[2,3]]`
   Output: `[2,3]`

3. Input: `edges = [[3,4],[1,2],[2,4],[1,3],[4,5]]`
   Output: `[1,3]`
   The cycle is 1 – 2 – 4 – 3 – 1; `[4,5]` comes after it in the list but isn't part of it.

## Constraints

- 3 ≤ `n` ≤ 1000, and there are exactly `n` edges.
- Each edge is `[a, b]` with 1 ≤ a < b ≤ `n`; no edge appears twice.
- The edges form one connected graph.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
