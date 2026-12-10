---
title: 15 2-D Dynamic Programming
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 15 2-D Dynamic Programming

When the state needs two values, such as a cell in a grid, a position in each of two strings, or the ends of a range, the DP table becomes two-dimensional. The method is the same; the hard part is choosing the state.

<!-- Section diagram: to be added. -->

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Grid and two-sequence DP | ⬜ not-started | dp[i][j] over a grid or over a prefix of each of two strings |
| Knapsack problems | ⬜ not-started | Choose items under a limit, for the best value or the number of ways |
| Interval and state-machine DP | ⬜ not-started | DP over sub-ranges, and DP that tracks which state you are in |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Unique Paths](https://leetcode.com/problems/unique-paths/) | Medium | ● | Grid DP |  | ⬜ todo |
| 2 | [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/) | Medium | ● | Two-sequence DP |  | ⬜ todo |
| 3 | [Best Time to Buy and Sell Stock with Cooldown](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/) | Medium |  | State-machine DP |  | ⬜ todo |
| 4 | [Coin Change II](https://leetcode.com/problems/coin-change-ii/) | Medium |  | Unbounded knapsack (count ways) |  | ⬜ todo |
| 5 | [Target Sum](https://leetcode.com/problems/target-sum/) | Medium |  | 0/1 knapsack (count ways) |  | ⬜ todo |
| 6 | [Interleaving String](https://leetcode.com/problems/interleaving-string/) | Medium |  | Two-sequence DP |  | ⬜ todo |
| 7 | [Longest Increasing Path in a Matrix](https://leetcode.com/problems/longest-increasing-path-in-a-matrix/) | Hard |  | DFS with memoisation on a grid |  | ⬜ todo |
| 8 | [Distinct Subsequences](https://leetcode.com/problems/distinct-subsequences/) | Hard |  | Two-sequence DP |  | ⬜ todo |
| 9 | [Edit Distance](https://leetcode.com/problems/edit-distance/) | Medium |  | Two-sequence DP |  | ⬜ todo |
| 10 | [Burst Balloons](https://leetcode.com/problems/burst-balloons/) | Hard |  | Interval DP |  | ⬜ todo |
| 11 | [Regular Expression Matching](https://leetcode.com/problems/regular-expression-matching/) | Hard |  | Two-sequence DP |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [14 1-D Dynamic Programming](../14-1d-dynamic-programming/): dynamic programming with one changing value.

## After this section

- [16 Greedy](../16-greedy/): taking the best local choice, and proving it is safe.
