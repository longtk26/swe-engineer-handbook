---
title: Graph Valid Tree
section: 12-graphs
level: Medium
core: true
pattern: Union-find or DFS
leetcode: https://leetcode.com/problems/graph-valid-tree/
free: https://www.lintcode.com/problem/178/
---

# Graph Valid Tree

## Problem

A graph has `n` nodes, numbered `0` to `n - 1`, and a list of undirected edges `[a, b]`. Return `true` if these edges form a tree: every node can reach every other node, and there is no cycle. Otherwise return `false`.

## Examples

1. Input: `n = 5`, `edges = [[0,1],[0,2],[2,3],[2,4]]`
   Output: `true`

2. Input: `n = 5`, `edges = [[0,1],[1,2],[2,0],[3,4]]`
   Output: `false`
   0 – 1 – 2 is a cycle, and nodes 3 and 4 can't reach the others.

3. Input: `n = 4`, `edges = [[0,1],[2,3]]`
   Output: `false`
   No cycle, but the graph is in two pieces.

4. Input: `n = 1`, `edges = []`
   Output: `true`
   A single node is a tree.

## Constraints

- 1 ≤ `n` ≤ 2000
- 0 ≤ number of edges ≤ 5000
- Each edge is `[a, b]` with 0 ≤ a, b < `n` and a ≠ b; no edge appears twice.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
