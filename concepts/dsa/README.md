---
title: DSA track
track: dsa
roadmap: https://neetcode.io/roadmap
---

# DSA track

Data structures and algorithms for coding interviews: the core data structures, the patterns that solve most interview problems, and how to explain a solution out loud while you code it.

The order follows the [NeetCode roadmap](https://neetcode.io/roadmap), with a Foundations section added before it. Read the sections in order the first time; later, jump to any page. Each section's overview ends with its NeetCode 150 problems: solve the core ones before moving on, in Python or TypeScript.

**Progress:** 1 approved · 44 draft · 0 needs-rewrite · 0 not-started (45 pages)

**Problems:** 0/150 solved (core 0/78)

Status legend: ⬜ not-started · 📝 draft · 🔁 needs-rewrite · ✅ approved · ↪ covered on another page. The **Group** column says whether a page explains a data structure, an algorithm or a pattern; **Covers** lists the topics it includes.

## Sections

| # | Section | Pages | What it's about |
|---|---|---|---|
| 01 | [Foundations](01-foundations/) | 5 | Big-O, recursion, sorting, the language toolkit, and how to solve a problem out loud |
| 02 | [Arrays & Hashing](02-arrays-and-hashing/) | 4 | Arrays, strings and hash maps: the structures most problems start from |
| 03 | [Two Pointers](03-two-pointers/) | 1 | Two indexes moving through an array to avoid nested loops |
| 04 | [Sliding Window](04-sliding-window/) | 2 | A window over a contiguous range that grows and shrinks |
| 05 | [Stack](05-stack/) | 2 | Last in, first out: matching pairs and the next greater element |
| 06 | [Binary Search](06-binary-search/) | 2 | Halving the search space on sorted data and on answers |
| 07 | [Linked List](07-linked-list/) | 3 | Nodes joined by pointers: reversal, fast and slow pointers, and LRU caches |
| 08 | [Trees](08-trees/) | 3 | Binary trees, binary search trees, and recursion over them |
| 09 | [Tries](09-tries/) | 1 | Prefix trees for words and prefixes |
| 10 | [Heap / Priority Queue](10-heap-priority-queue/) | 2 | Heaps for the smallest or largest item, top k and running medians |
| 11 | [Backtracking](11-backtracking/) | 2 | Trying every choice, undoing it, and pruning dead ends |
| 12 | [Graphs](12-graphs/) | 4 | Graphs and grids: BFS, DFS, topological sort and union-find |
| 13 | [Advanced Graphs](13-advanced-graphs/) | 3 | Weighted graphs: shortest paths, spanning trees and Eulerian paths |
| 14 | [1-D Dynamic Programming](14-1d-dynamic-programming/) | 2 | Dynamic programming with one changing value |
| 15 | [2-D Dynamic Programming](15-2d-dynamic-programming/) | 3 | Dynamic programming over grids, two strings and ranges |
| 16 | [Greedy](16-greedy/) | 2 | Taking the best local choice, and proving it is safe |
| 17 | [Intervals](17-intervals/) | 1 | Ranges with a start and an end: merging, overlaps and rooms |
| 18 | [Math & Geometry](18-math-and-geometry/) | 2 | Matrix tricks and the bits of math interviews use |
| 19 | [Bit Manipulation](19-bit-manipulation/) | 1 | Working with numbers one bit at a time |

## Concepts by section

### 01 Foundations

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Big-O: time and space complexity](01-foundations/big-o-time-and-space-complexity.md) | Foundations | Big-O, reading cost from code, amortised cost, average vs worst case, space complexity, constraints | 📝 draft |
| [Recursion and the call stack](01-foundations/recursion-and-the-call-stack.md) | Foundations | Base case, recursive case, call stack, stack overflow, memoisation | 📝 draft |
| [Sorting algorithms](01-foundations/sorting-algorithms.md) | Foundations | Merge sort, quicksort, counting sort, stable sort, built-in sort with a key | 📝 draft |
| [Python and TypeScript for coding interviews](01-foundations/python-and-typescript-for-coding-interviews.md) | Foundations | Lists, dicts, sets, deque, heapq, Counter, bisect; arrays, Map, Set and what TypeScript lacks | 📝 draft |
| [Solving a problem out loud](01-foundations/solving-a-problem-out-loud.md) | Foundations | Restate, clarify, examples, brute force, optimise, code, test, complexity | 📝 draft |

### 02 Arrays & Hashing

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Arrays and strings](02-arrays-and-hashing/arrays-and-strings.md) | Data structure | Static and dynamic arrays, amortised append, string immutability, encoding strings | 📝 draft |
| [Hash maps and sets](02-arrays-and-hashing/hash-maps-and-sets.md) | Data structure | Hashing, collisions, load factor, average vs worst case | 📝 draft |
| [Frequency counting and bucket sort](02-arrays-and-hashing/frequency-counting-and-bucket-sort.md) | Pattern | Counting characters, grouping by a key, bucket sort for top k | ✅ approved |
| [Prefix sums and products](02-arrays-and-hashing/prefix-sums-and-products.md) | Pattern | Prefix sums, prefix and suffix products, range queries | 📝 draft |

### 03 Two Pointers

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Two pointers](03-two-pointers/two-pointers.md) | Pattern | Opposite ends, same direction, sort then two pointers | 📝 draft |

### 04 Sliding Window

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Sliding window](04-sliding-window/sliding-window.md) | Pattern | Fixed-size window, variable-size window, counts inside the window | 📝 draft |
| [Monotonic deque](04-sliding-window/monotonic-deque.md) | Pattern | Deque kept in order, window maximum and minimum | 📝 draft |

### 05 Stack

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Stacks](05-stack/stacks.md) | Data structure | Push and pop, matching brackets, evaluating expressions, min stack | 📝 draft |
| [Monotonic stack](05-stack/monotonic-stack.md) | Pattern | Next greater element, next smaller element, histogram areas | 📝 draft |

### 06 Binary Search

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Binary search](06-binary-search/binary-search.md) | Algorithm | Loop invariants, lower and upper bound, rotated arrays, 2D matrices | 📝 draft |
| [Binary search on the answer](06-binary-search/binary-search-on-the-answer.md) | Pattern | Monotonic condition, minimum feasible value, partitions | 📝 draft |

### 07 Linked List

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Linked lists](07-linked-list/linked-lists.md) | Data structure | Singly and doubly linked lists, dummy head, in-place reversal, merging | 📝 draft |
| [Fast and slow pointers](07-linked-list/fast-and-slow-pointers.md) | Pattern | Cycle detection, finding the middle, Floyd's algorithm, a gap of n nodes | 📝 draft |
| [Combining a hash map and a linked list](07-linked-list/combining-a-hash-map-and-a-linked-list.md) | Pattern | LRU cache, copying a list with extra pointers | 📝 draft |

### 08 Trees

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Binary trees and traversals](08-trees/binary-trees-and-traversals.md) | Data structure | Pre-order, in-order, post-order, level order (BFS), building and serialising trees | 📝 draft |
| [Binary search trees](08-trees/binary-search-trees.md) | Data structure | BST property, search, insert, validation with bounds, in-order gives sorted order | 📝 draft |
| [Recursion on trees](08-trees/recursion-on-trees.md) | Pattern | Passing state down, returning values up, a global best, height and diameter | 📝 draft |

### 09 Tries

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Tries](09-tries/tries.md) | Data structure | Insert, search, prefix search, wildcards, trie with backtracking | 📝 draft |

### 10 Heap / Priority Queue

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Heaps and priority queues](10-heap-priority-queue/heaps-and-priority-queues.md) | Data structure | Binary heap, push and pop, heapify, min-heap vs max-heap | 📝 draft |
| [Top k and two heaps](10-heap-priority-queue/top-k-and-two-heaps.md) | Pattern | Heap of size k, k-way merge, two heaps for a median | 📝 draft |

### 11 Backtracking

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Backtracking](11-backtracking/backtracking.md) | Pattern | Decision trees, choose-explore-undo, pruning, constraints such as N-Queens | 📝 draft |
| [Subsets, combinations and permutations](11-backtracking/subsets-combinations-and-permutations.md) | Pattern | Include or exclude, start index, used flags, skipping duplicates | 📝 draft |

### 12 Graphs

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Graphs and how to store them](12-graphs/graphs-and-how-to-store-them.md) | Data structure | Nodes and edges, directed and undirected, adjacency list and matrix, grids as graphs | 📝 draft |
| [BFS and DFS on graphs and grids](12-graphs/bfs-and-dfs-on-graphs-and-grids.md) | Algorithm | Visited sets, flood fill, multi-source BFS, shortest path in unweighted graphs | 📝 draft |
| [Topological sort](12-graphs/topological-sort.md) | Algorithm | Directed acyclic graphs, Kahn's algorithm, DFS order, cycle detection | 📝 draft |
| [Union-find](12-graphs/union-find.md) | Data structure | Disjoint sets, union by rank, path compression, connected components | 📝 draft |

### 13 Advanced Graphs

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Shortest paths: Dijkstra and Bellman-Ford](13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md) | Algorithm | Dijkstra with a heap, Bellman-Ford, limited number of stops, minimax paths | 📝 draft |
| [Minimum spanning trees: Prim and Kruskal](13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md) | Algorithm | Prim with a heap, Kruskal with union-find | 📝 draft |
| [Eulerian paths](13-advanced-graphs/eulerian-paths.md) | Algorithm | Using every edge once, Hierholzer's algorithm | 📝 draft |

### 14 1-D Dynamic Programming

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Dynamic programming basics](14-1d-dynamic-programming/dynamic-programming-basics.md) | Pattern | Overlapping subproblems, memoisation, tabulation, state and transition, space optimisation | 📝 draft |
| [1-D dynamic programming patterns](14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md) | Pattern | Take or skip, ways to decode, unbounded and 0/1 knapsack on one array, longest increasing subsequence, palindromes | 📝 draft |

### 15 2-D Dynamic Programming

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Grid and two-sequence DP](15-2d-dynamic-programming/grid-and-two-sequence-dp.md) | Pattern | Paths in a grid, longest common subsequence, edit distance, matching | 📝 draft |
| [Knapsack problems](15-2d-dynamic-programming/knapsack-problems.md) | Pattern | 0/1 knapsack, unbounded knapsack, counting the ways, target sums | 📝 draft |
| [Interval and state-machine DP](15-2d-dynamic-programming/interval-and-state-machine-dp.md) | Pattern | dp over ranges, the last choice in a range, states such as holding or cooling down | 📝 draft |

### 16 Greedy

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Greedy algorithms](16-greedy/greedy-algorithms.md) | Pattern | Local choices, exchange arguments, furthest reach, last occurrence | 📝 draft |
| [Kadane's algorithm](16-greedy/kadanes-algorithm.md) | Algorithm | Maximum subarray, resetting a running sum | 📝 draft |

### 17 Intervals

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Interval problems](17-intervals/interval-problems.md) | Pattern | Sort by start or end, merge, insert, remove overlaps, sweep line, heap of end times | 📝 draft |

### 18 Math & Geometry

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Matrix techniques](18-math-and-geometry/matrix-techniques.md) | Pattern | Transpose and reverse, spiral order with shrinking bounds, in-place markers | 📝 draft |
| [Math for coding interviews](18-math-and-geometry/math-for-coding-interviews.md) | Pattern | Digits and carries, fast exponentiation, long multiplication, cycle detection | 📝 draft |

### 19 Bit Manipulation

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Bit manipulation](19-bit-manipulation/bit-manipulation.md) | Pattern | Binary, two's complement, AND, OR, XOR, shifts, masks, 32-bit limits in TypeScript | 📝 draft |
