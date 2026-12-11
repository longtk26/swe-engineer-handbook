---
title: 13 Advanced Graphs
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 13 Advanced Graphs

When edges have weights, BFS no longer finds the shortest path. This section covers the classic algorithms for weighted graphs: Dijkstra and Bellman-Ford for shortest paths, Prim and Kruskal for minimum spanning trees, and Hierholzer's algorithm for using every edge once.

![A decision chart: the cheapest path leads to BFS, Dijkstra or Bellman-Ford depending on the weights and any limit on edges; joining every node at the lowest total cost leads to Prim or Kruskal; using every edge once leads to Hierholzer](diagrams/weighted-graph-algorithms.drawio.svg)

Start from what the problem asks for: the cheapest path, the cheapest way to join everything, or every edge exactly once; for paths, the weights and any limit on the number of edges decide the algorithm.

## Concepts

### Algorithms

| Concept | Status | In one line |
|---|---|---|
| [Shortest paths: Dijkstra and Bellman-Ford](shortest-paths-dijkstra-and-bellman-ford.md) | 📝 draft | Find the cheapest path in a weighted graph, and which algorithm fits which limits |
| [Minimum spanning trees: Prim and Kruskal](minimum-spanning-trees-prim-and-kruskal.md) | 📝 draft | Connect every node at the lowest total cost |
| [Eulerian paths](eulerian-paths.md) | 📝 draft | Walk through every edge exactly once, as in rebuilding a travel itinerary |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Reconstruct Itinerary](https://leetcode.com/problems/reconstruct-itinerary/) | Hard |  | Eulerian path (Hierholzer) | Sort each airport's tickets and always fly the smallest unused one; append an airport when it has no tickets left, then reverse. A dead end taken early lands at the end on its own | ⬜ todo |
| 2 | [Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/) | Medium | ● | Minimum spanning tree (Prim) | Every pair of points is an edge weighted by Manhattan distance, so use Prim with arrays: `best[v]` is the cheapest link to the tree; add the closest point n times. O(n²), no edge list | ⬜ todo |
| 3 | [Network Delay Time](https://leetcode.com/problems/network-delay-time/) | Medium |  | Dijkstra | Dijkstra from k with a min-heap; the answer is the largest final distance, or −1 if some server is never reached | ⬜ todo |
| 4 | [Swim in Rising Water](https://leetcode.com/problems/swim-in-rising-water/) | Hard |  | Dijkstra on a grid (minimax) | Dijkstra on the cells where a path costs its highest cell: push `max(t, height)`; the first time the bottom-right cell is popped, t is the answer | ⬜ todo |
| 5 | [Alien Dictionary](https://leetcode.com/problems/alien-dictionary/) ([free version](https://www.lintcode.com/problem/892/)) | Hard | ● | Topological sort | Compare neighbouring words at their first different letter to get one edge each; a word before its own prefix is invalid. Topological sort over every letter that appears; a cycle means `""` | ⬜ todo |
| 6 | [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/) | Medium |  | Bellman-Ford | Bellman-Ford for k + 1 rounds, each round reading a copy of the previous round's prices so a round adds at most one flight | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [12 Graphs](../12-graphs/): graphs and grids: BFS, DFS, topological sort and union-find.

## After this section

- [14 1-D Dynamic Programming](../14-1d-dynamic-programming/): dynamic programming with one changing value.
