---
title: Clone Graph
section: 12-graphs
level: Medium
core: true
pattern: DFS with a hash map of copies
leetcode: https://leetcode.com/problems/clone-graph/
---

# Clone Graph

## Problem

You get one node of a connected, undirected graph. Each node has a value `val` and a list `neighbors` of the nodes it's joined to. Build a deep copy of the whole graph: a new node for every original node, with the same value, and neighbour lists that point to the **new** nodes, in the same order. Return the copy of the node you were given, or nothing if you were given nothing.

The node type is `Node` (`val`, `neighbors`).

## Examples

The tests write a graph as an adjacency list: entry `i` lists the values of the neighbours of the node whose value is `i + 1`. Your function gets the node with value 1.

1. Input: `adjacency = [[2, 3, 4], [1], [1, 4], [1, 3]]`
   Output: `[[2, 3, 4], [1], [1, 4], [1, 3]]`
   Node 1 is joined to 2, 3 and 4, and 3 and 4 are also joined to each other. The copy has the same shape, made of new nodes.

2. Input: `adjacency = [[]]`
   Output: `[[]]`
   One node and no edges.

3. Input: `adjacency = []`
   Output: `[]`
   No graph at all: return `None` (`null` in TypeScript).

## Testing

The tests call `clone_and_check` (`cloneAndCheck` in TypeScript), a helper already in your stub. It runs your `clone_graph` and fails the case if the copy reaches any node of the original graph, so returning the node you were given doesn't pass. Write `clone_graph` and leave the helper as it is.

## Constraints

- 0 ≤ number of nodes ≤ 100
- The values are 1, 2, …, n, one per node.
- No node is joined to itself, and no edge appears twice.
- Every node can be reached from the node you're given.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
