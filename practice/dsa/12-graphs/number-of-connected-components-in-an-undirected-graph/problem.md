---
title: Number of Connected Components in an Undirected Graph
section: 12-graphs
level: Medium
core: true
pattern: Union-find or DFS
leetcode: https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/
free: https://www.lintcode.com/problem/3651/
---

# Number of Connected Components in an Undirected Graph

## Problem

A graph has `n` nodes, numbered `0` to `n - 1`, and a list of undirected edges `[a, b]`. A connected component is a group of nodes where you can get from any node to any other by following edges, and no edge leads out of the group. A node with no edges is a component on its own. Return how many connected components the graph has.

## Examples

1. Input: `n = 6`, `edges = [[0,1],[1,2],[3,4]]`
   Output: `3`
   The groups are {0, 1, 2}, {3, 4} and {5}.

2. Input: `n = 5`, `edges = [[0,1],[1,2],[2,0],[3,4]]`
   Output: `2`
   The loop 0 – 1 – 2 is still one group.

3. Input: `n = 1`, `edges = []`
   Output: `1`

## Constraints

- 1 ≤ `n` ≤ 2000
- 0 ≤ number of edges ≤ 5000
- Each edge is `[a, b]` with 0 ≤ a, b < `n` and a ≠ b; no edge appears twice.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
