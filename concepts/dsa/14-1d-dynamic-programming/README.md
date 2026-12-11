---
title: 14 1-D Dynamic Programming
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 14 1-D Dynamic Programming

Dynamic programming solves a problem by combining answers to smaller versions of it, each computed once. Start here with problems where the state is a single index: define what dp[i] means, how it comes from earlier entries, and the base cases.

![The call tree of f(5) for f(n) = f(n − 1) + f(n − 2): 15 calls, 9 of them repeats shown in orange; storing each answer the first time leaves a table of six values, f(0) to f(5)](diagrams/memo-collapses-recursion-tree.drawio.svg)

The plain recursion asks the same smaller questions again and again (every orange call); storing each answer once turns 15 calls into 6 table entries, and exponential time into linear time.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Dynamic programming basics](dynamic-programming-basics.md) | 📝 draft | Break a problem into smaller ones, solve each once, and build up the answer |
| [1-D dynamic programming patterns](1-d-dynamic-programming-patterns.md) | 📝 draft | The shapes that come back again and again when the state is a single index |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) | Easy | ● | DP like Fibonacci | ways(n) = ways(n − 1) + ways(n − 2), with ways(0) = ways(1) = 1: the Fibonacci numbers, kept in two variables. O(n) time, O(1) space | ⬜ todo |
| 2 | [Min Cost Climbing Stairs](https://leetcode.com/problems/min-cost-climbing-stairs/) | Easy |  | 1-D DP | dp[i] = cheapest way to stand on step i = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2]), with dp[0] = dp[1] = 0; the answer is dp[n], the landing past the last step | ⬜ todo |
| 3 | [House Robber](https://leetcode.com/problems/house-robber/) | Medium | ● | Take or skip | Take or skip: best of the first i houses = max(best of i − 1, nums[i − 1] + best of i − 2); two variables are enough | ⬜ todo |
| 4 | [House Robber II](https://leetcode.com/problems/house-robber-ii/) | Medium | ● | Take or skip, circular | The first and last houses are neighbours, so never take both: run House Robber on nums[1:] and on nums[:-1] and take the larger; one house alone is its own answer | ⬜ todo |
| 5 | [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/) | Medium | ● | Expand around the centre | Expand from each of the 2n − 1 centres (every character and every gap) while the two ends match; keep the longest span. O(n²) time, O(1) space | ⬜ todo |
| 6 | [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/) | Medium | ● | Expand around the centre | Expand from each of the 2n − 1 centres and count one palindrome for every step where the two ends still match. O(n²) time, O(1) space | ⬜ todo |
| 7 | [Decode Ways](https://leetcode.com/problems/decode-ways/) | Medium | ● | 1-D DP over prefixes | dp[i] = ways to decode the first i digits: add dp[i − 1] if the last digit isn't 0, and dp[i − 2] if the last two form 10 to 26; dp[0] = 1 | ⬜ todo |
| 8 | [Coin Change](https://leetcode.com/problems/coin-change/) | Medium | ● | Unbounded knapsack (minimum) | dp[a] = min(dp[a − c] + 1) over coins c ≤ a, with dp[0] = 0 and amount + 1 standing for "impossible"; return −1 if dp[amount] never came down. O(amount × coins) | ⬜ todo |
| 9 | [Maximum Product Subarray](https://leetcode.com/problems/maximum-product-subarray/) | Medium | ● | Track both minimum and maximum | Carry the largest and the smallest product ending here, both computed from the old pair: max(x, hi·x, lo·x) and min(x, hi·x, lo·x); a negative x turns the smallest into the largest | ⬜ todo |
| 10 | [Word Break](https://leetcode.com/problems/word-break/) | Medium | ● | 1-D DP over prefixes | ok[i] = the first i letters split into words: true if some word ends at i and ok[i − len(word)] is true; ok[0] = true, words in a set, try only lengths up to the longest word | ⬜ todo |
| 11 | [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) | Medium | ● | 1-D DP or patience sorting | dp[i] = longest increasing subsequence ending at nums[i] = 1 + the best dp[j] with j < i and nums[j] < nums[i]: O(n²). Or keep the smallest tail for each length and overwrite the first tail ≥ x (bisect_left): O(n log n) | ⬜ todo |
| 12 | [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/) | Medium |  | 0/1 knapsack | An odd total can't split. Otherwise it's subset sum to total / 2: a boolean array of reachable sums, updated from high to low for each number so it's used once. O(n × sum) | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [13 Advanced Graphs](../13-advanced-graphs/): weighted graphs: shortest paths, spanning trees and Eulerian paths.

## After this section

- [15 2-D Dynamic Programming](../15-2d-dynamic-programming/): dynamic programming over grids, two strings and ranges.
