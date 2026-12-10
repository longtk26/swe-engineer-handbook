---
title: 12 Graphs
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 12 Graphs

Many problems are graphs in disguise: a grid of cells, courses with prerequisites, words one letter apart. Once you see the nodes and edges, a handful of algorithms covers most of them: DFS and BFS, topological sort, and union-find.

<!-- Section diagram: to be added. -->

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| Graphs and how to store them | ⬜ not-started | What a graph is and how to build one from the input |
| Union-find | ⬜ not-started | Track which nodes are connected as edges arrive, in near-constant time |

### Algorithms

| Concept | Status | In one line |
|---|---|---|
| BFS and DFS on graphs and grids | ⬜ not-started | The two ways to explore a graph, and when to use each |
| Topological sort | ⬜ not-started | Order tasks so every prerequisite comes first, or find that it's impossible |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | ● | DFS or BFS on a grid |  | ⬜ todo |
| 2 | [Clone Graph](https://leetcode.com/problems/clone-graph/) | Medium | ● | DFS with a hash map of copies |  | ⬜ todo |
| 3 | [Max Area of Island](https://leetcode.com/problems/max-area-of-island/) | Medium |  | DFS on a grid |  | ⬜ todo |
| 4 | [Pacific Atlantic Water Flow](https://leetcode.com/problems/pacific-atlantic-water-flow/) | Medium | ● | DFS from the borders |  | ⬜ todo |
| 5 | [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/) | Medium |  | DFS from the borders |  | ⬜ todo |
| 6 | [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium |  | Multi-source BFS |  | ⬜ todo |
| 7 | [Walls and Gates](https://leetcode.com/problems/walls-and-gates/) ([free version](https://www.lintcode.com/problem/663/)) | Medium |  | Multi-source BFS |  | ⬜ todo |
| 8 | [Course Schedule](https://leetcode.com/problems/course-schedule/) | Medium | ● | Topological sort, cycle detection |  | ⬜ todo |
| 9 | [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium |  | Topological sort |  | ⬜ todo |
| 10 | [Redundant Connection](https://leetcode.com/problems/redundant-connection/) | Medium |  | Union-find |  | ⬜ todo |
| 11 | [Number of Connected Components in an Undirected Graph](https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/) ([free version](https://www.lintcode.com/problem/3651/)) | Medium | ● | Union-find or DFS |  | ⬜ todo |
| 12 | [Graph Valid Tree](https://leetcode.com/problems/graph-valid-tree/) ([free version](https://www.lintcode.com/problem/178/)) | Medium | ● | Union-find or DFS |  | ⬜ todo |
| 13 | [Word Ladder](https://leetcode.com/problems/word-ladder/) | Hard |  | BFS shortest path |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [11 Backtracking](../11-backtracking/): trying every choice, undoing it, and pruning dead ends.

## After this section

- [13 Advanced Graphs](../13-advanced-graphs/): weighted graphs: shortest paths, spanning trees and Eulerian paths.
