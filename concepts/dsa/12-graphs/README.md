---
title: 12 Graphs
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 12 Graphs

Many problems are graphs in disguise: a grid of cells, courses with prerequisites, words one letter apart. Once you see the nodes and edges, a handful of algorithms covers most of them: DFS and BFS, topological sort, and union-find.

![Choosing a graph algorithm: fewest steps with equal costs leads to BFS; an order with before-and-after rules leads to topological sort; edges arriving one at a time with connectivity questions lead to union-find; anything else is DFS or BFS from every unvisited node](diagrams/choosing-a-graph-algorithm.drawio.svg)

Ask the three questions from the top, and the first yes picks the algorithm. Everything else (islands, regions, what can reach what) is a plain DFS or BFS started from every node not yet visited.

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Graphs and how to store them](graphs-and-how-to-store-them.md) | 📝 draft | What a graph is and how to build one from the input |
| [Union-find](union-find.md) | 📝 draft | Track which nodes are connected as edges arrive, in near-constant time |

### Algorithms

| Concept | Status | In one line |
|---|---|---|
| [BFS and DFS on graphs and grids](bfs-and-dfs-on-graphs-and-grids.md) | 📝 draft | The two ways to explore a graph, and when to use each |
| [Topological sort](topological-sort.md) | 📝 draft | Order tasks so every prerequisite comes first, or find that it's impossible |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Number of Islands](https://leetcode.com/problems/number-of-islands/) | Medium | ● | DFS or BFS on a grid | Scan every cell; each land cell not yet visited starts a new island: count it, then flood-fill (DFS or BFS) the whole island so none of it is counted again | ⬜ todo |
| 2 | [Clone Graph](https://leetcode.com/problems/clone-graph/) | Medium | ● | DFS with a hash map of copies | Walk the graph with a map from each original node to its copy; put the copy in the map before visiting the neighbours, so a cycle finds the existing copy instead of looping | ⬜ todo |
| 3 | [Max Area of Island](https://leetcode.com/problems/max-area-of-island/) | Medium |  | DFS on a grid | The same flood fill from every unvisited land cell, but the fill returns how many cells it marked; keep the largest | ⬜ todo |
| 4 | [Pacific Atlantic Water Flow](https://leetcode.com/problems/pacific-atlantic-water-flow/) | Medium | ● | DFS from the borders | Turn it around: from each ocean's border cells, search uphill (to neighbours of equal or greater height); the answer is the cells both searches reach | ⬜ todo |
| 5 | [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/) | Medium |  | DFS from the borders | Flood-fill from every O on the border and mark it safe; afterwards every O still unmarked is enclosed: flip it to X, and turn the safe marks back into O | ⬜ todo |
| 6 | [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) | Medium |  | Multi-source BFS | Put every rotten orange in the queue at minute 0 and BFS one layer per minute, counting the fresh ones left; any left over when the queue empties means -1 | ⬜ todo |
| 7 | [Walls and Gates](https://leetcode.com/problems/walls-and-gates/) ([free version](https://www.lintcode.com/problem/663/)) | Medium |  | Multi-source BFS | Multi-source BFS: queue every gate at distance 0; a room is filled the first time a ring reaches it, which is its distance to the nearest gate, so only step into rooms still at INF | ⬜ todo |
| 8 | [Course Schedule](https://leetcode.com/problems/course-schedule/) | Medium | ● | Topological sort, cycle detection | Edge b → a for each [a, b], then Kahn's algorithm: repeatedly take a course with in-degree 0; all can be finished only if every course gets taken (no cycle) | ⬜ todo |
| 9 | [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Medium |  | Topological sort | Kahn's algorithm again: the order in which courses leave the queue is the answer; if fewer than n come out, a cycle blocks the rest, so return [] | ⬜ todo |
| 10 | [Redundant Connection](https://leetcode.com/problems/redundant-connection/) | Medium |  | Union-find | Union the edges in input order; the first edge whose two ends already have the same root closes the cycle, and it's the cycle's last edge in the input | ⬜ todo |
| 11 | [Number of Connected Components in an Undirected Graph](https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/) ([free version](https://www.lintcode.com/problem/3651/)) | Medium | ● | Union-find or DFS | Union-find starting from n groups: every union that joins two different groups lowers the count by 1 (or count how many DFS runs it takes to visit every node) | ⬜ todo |
| 12 | [Graph Valid Tree](https://leetcode.com/problems/graph-valid-tree/) ([free version](https://www.lintcode.com/problem/178/)) | Medium | ● | Union-find or DFS | A tree has exactly n − 1 edges; with that count, it's a tree if no union finds both ends already connected (no cycle), or equally if one DFS reaches all n nodes | ⬜ todo |
| 13 | [Word Ladder](https://leetcode.com/problems/word-ladder/) | Hard |  | BFS shortest path | BFS from the start word, one layer per step; find neighbours by changing one letter at a time (or by wildcard patterns like h*t) and remove each word from the set once reached | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [11 Backtracking](../11-backtracking/): trying every choice, undoing it, and pruning dead ends.

## After this section

- [13 Advanced Graphs](../13-advanced-graphs/): weighted graphs: shortest paths, spanning trees and Eulerian paths.
