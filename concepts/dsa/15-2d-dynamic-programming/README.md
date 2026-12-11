---
title: 15 2-D Dynamic Programming
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 15 2-D Dynamic Programming

When the state needs two values, such as a cell in a grid, a position in each of two strings, or the ends of a range, the DP table becomes two-dimensional. The method is the same; the hard part is choosing the state.

![Three small tables: in a grid a cell reads the cells above and to its left; in a two-string table it also reads the diagonal; in a range table it reads every shorter range inside it](diagrams/dp-table-shapes.drawio.svg)

Each new cell (green) reads only cells that are already filled (blue): above and left in a grid, the diagonal too for two strings, and every shorter range for intervals. That is what sets the order in which each table is filled.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Grid and two-sequence DP](grid-and-two-sequence-dp.md) | 📝 draft | dp[i][j] over a grid or over a prefix of each of two strings |
| [Knapsack problems](knapsack-problems.md) | 📝 draft | Choose items under a limit, for the best value or the number of ways |
| [Interval and state-machine DP](interval-and-state-machine-dp.md) | 📝 draft | DP over sub-ranges, and DP that tracks which state you are in |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Unique Paths](https://leetcode.com/problems/unique-paths/) | Medium | ● | Grid DP | `dp[r][c] = dp[r − 1][c] + dp[r][c − 1]`, with the first row and column all 1. One row is enough: `row[c] += row[c − 1]` | ⬜ todo |
| 2 | [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/) | Medium | ● | Two-sequence DP | An (m + 1) × (n + 1) table of prefixes: equal last letters take the diagonal + 1, otherwise the larger of above and left | ⬜ todo |
| 3 | [Best Time to Buy and Sell Stock with Cooldown](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/) | Medium |  | State-machine DP | Three states per day: `hold = max(hold, rest − p)`, `sold = hold + p`, `rest = max(rest, sold)`, updated together; answer `max(sold, rest)` | ⬜ todo |
| 4 | [Coin Change II](https://leetcode.com/problems/coin-change-ii/) | Medium |  | Unbounded knapsack (count ways) | `ways[0] = 1`; coins in the outer loop, amounts rising in the inner: `ways[a] += ways[a − coin]`, so each mix is counted once | ⬜ todo |
| 5 | [Target Sum](https://leetcode.com/problems/target-sum/) | Medium |  | 0/1 knapsack (count ways) | The plus group must add up to `(total + target) / 2`; check parity and `abs(target) ≤ total`, then count subsets with a 0/1 loop from high to low | ⬜ todo |
| 6 | [Interleaving String](https://leetcode.com/problems/interleaving-string/) | Medium |  | Two-sequence DP | Check the lengths; `dp[i][j]`: `s1[:i]` and `s2[:j]` make the first `i + j` of `s3`, true if its last character can come from `s1` (above) or `s2` (left) | ⬜ todo |
| 7 | [Longest Increasing Path in a Matrix](https://leetcode.com/problems/longest-increasing-path-in-a-matrix/) | Hard |  | DFS with memoisation on a grid | DFS from every cell with a cache of the longest path starting there; strictly increasing means no cycles, so each cell is computed once | ⬜ todo |
| 8 | [Distinct Subsequences](https://leetcode.com/problems/distinct-subsequences/) | Hard |  | Two-sequence DP | `dp[i][0] = 1`; `dp[i][j] = dp[i − 1][j]`, plus `dp[i − 1][j − 1]` when `s[i − 1] == t[j − 1]` | ⬜ todo |
| 9 | [Edit Distance](https://leetcode.com/problems/edit-distance/) | Medium |  | Two-sequence DP | `dp[i][0] = i`, `dp[0][j] = j`; equal letters take the diagonal, otherwise 1 + the smallest of diagonal (replace), above (delete) and left (insert) | ⬜ todo |
| 10 | [Burst Balloons](https://leetcode.com/problems/burst-balloons/) | Hard |  | Interval DP | Pad with 1s; over the open range `(l, r)`, choose `k` as the last balloon: `dp[l][k] + dp[k][r] + v[l] · v[k] · v[r]`. Fill by range length | ⬜ todo |
| 11 | [Regular Expression Matching](https://leetcode.com/problems/regular-expression-matching/) | Hard |  | Two-sequence DP | `dp[i][j]`: `p[:j]` matches `s[:i]`. For `x*`: zero copies `dp[i][j − 2]`, or one more `dp[i − 1][j]` if `x` matches `s[i − 1]`; otherwise match and take the diagonal | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [14 1-D Dynamic Programming](../14-1d-dynamic-programming/): dynamic programming with one changing value.

## After this section

- [16 Greedy](../16-greedy/): taking the best local choice, and proving it is safe.
