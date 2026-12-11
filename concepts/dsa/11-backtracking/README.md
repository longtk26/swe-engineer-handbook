---
title: 11 Backtracking
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 11 Backtracking

Backtracking builds a solution one choice at a time and undoes the last choice when it leads nowhere. It explores a decision tree, so its cost is exponential; good pruning and a clear choose-explore-undo shape keep it manageable.

![Decision tree for picking numbers from 1, 2, 3, 4 that add up to 5: two branches reach exactly 5, four go over 5 and are cut, and one is never tried because the loop stopped](diagrams/pruned-decision-tree.drawio.svg)

Each level adds one number, each branch is cut the moment its sum passes 5, and because the numbers are sorted, one overshoot ends the whole loop at that level, so whole subtrees are never built.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Backtracking](backtracking.md) | 📝 draft | Explore every choice recursively, undo it, and cut branches that can't succeed |
| [Subsets, combinations and permutations](subsets-combinations-and-permutations.md) | 📝 draft | The three classic shapes of backtracking, and how to avoid duplicate results |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Subsets](https://leetcode.com/problems/subsets/) | Medium |  | Subsets: include or exclude | For each number, recurse once with it in the path and once without; when every number is decided, record a copy of the path. 2ⁿ subsets | ⬜ todo |
| 2 | [Combination Sum](https://leetcode.com/problems/combination-sum/) | Medium | ● | Combinations with reuse | Sort; loop from a start index, subtract the candidate and recurse with the same index, so it can repeat but nothing earlier can. Record at 0; break once a candidate is bigger than what's left | ⬜ todo |
| 3 | [Permutations](https://leetcode.com/problems/permutations/) | Medium |  | Permutations | Fill one position per level with any number not used yet, tracked in a used array; undo after the call, record when the path holds all n | ⬜ todo |
| 4 | [Subsets II](https://leetcode.com/problems/subsets-ii/) | Medium |  | Subsets, skip duplicates | Sort; in the start-index loop, skip `nums[i]` when `i > start` and `nums[i] == nums[i - 1]`, so each level tries each value once | ⬜ todo |
| 5 | [Combination Sum II](https://leetcode.com/problems/combination-sum-ii/) | Medium |  | Combinations, skip duplicates | Sort; recurse with `i + 1`, skip a value equal to the one just tried at the same level (`i > start`), and break once a candidate is bigger than what's left | ⬜ todo |
| 6 | [Word Search](https://leetcode.com/problems/word-search/) | Medium | ● | Backtracking on a grid | From each cell, DFS letter by letter; mark the cell before trying its four neighbours and restore it after, so no cell repeats in one path | ⬜ todo |
| 7 | [Palindrome Partitioning](https://leetcode.com/problems/palindrome-partitioning/) | Medium |  | Backtracking over cut positions | From position `i`, try every end `j`; if `s[i:j + 1]` is a palindrome, add it and recurse from `j + 1`. Record the pieces when `i` reaches the end | ⬜ todo |
| 8 | [Letter Combinations of a Phone Number](https://leetcode.com/problems/letter-combinations-of-a-phone-number/) | Medium |  | Combinations | One level per digit, looping over that digit's letters; record at full length. An empty input returns `[]`, not `[""]` | ⬜ todo |
| 9 | [N Queens](https://leetcode.com/problems/n-queens/) | Hard |  | Backtracking with constraints | One queen per row; sets of used columns, `row - col` and `row + col` make the safety check O(1). Add on place, remove on undo | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [10 Heap / Priority Queue](../10-heap-priority-queue/): heaps for the smallest or largest item, top k and running medians.

## After this section

- [12 Graphs](../12-graphs/): graphs and grids: BFS, DFS, topological sort and union-find.
