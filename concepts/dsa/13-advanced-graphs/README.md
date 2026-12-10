---
title: 13 Advanced Graphs
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 13 Advanced Graphs

When edges have weights, BFS no longer finds the shortest path. This section covers the classic algorithms for weighted graphs: Dijkstra and Bellman-Ford for shortest paths, Prim and Kruskal for minimum spanning trees, and Hierholzer's algorithm for using every edge once.

<!-- Section diagram: to be added. -->

## Concepts

### Algorithms

| Concept | Status | In one line |
|---|---|---|
| Shortest paths: Dijkstra and Bellman-Ford | ⬜ not-started | Find the cheapest path in a weighted graph, and which algorithm fits which limits |
| Minimum spanning trees: Prim and Kruskal | ⬜ not-started | Connect every node at the lowest total cost |
| Eulerian paths | ⬜ not-started | Walk through every edge exactly once, as in rebuilding a travel itinerary |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Reconstruct Itinerary](https://leetcode.com/problems/reconstruct-itinerary/) | Hard |  | Eulerian path (Hierholzer) |  | ⬜ todo |
| 2 | [Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/) | Medium | ● | Minimum spanning tree (Prim) |  | ⬜ todo |
| 3 | [Network Delay Time](https://leetcode.com/problems/network-delay-time/) | Medium |  | Dijkstra |  | ⬜ todo |
| 4 | [Swim in Rising Water](https://leetcode.com/problems/swim-in-rising-water/) | Hard |  | Dijkstra on a grid (minimax) |  | ⬜ todo |
| 5 | [Alien Dictionary](https://leetcode.com/problems/alien-dictionary/) ([free version](https://www.lintcode.com/problem/892/)) | Hard | ● | Topological sort |  | ⬜ todo |
| 6 | [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/) | Medium |  | Bellman-Ford |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [12 Graphs](../12-graphs/): graphs and grids: BFS, DFS, topological sort and union-find.

## After this section

- [14 1-D Dynamic Programming](../14-1d-dynamic-programming/): dynamic programming with one changing value.
