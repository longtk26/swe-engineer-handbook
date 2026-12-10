---
title: 04 Sliding Window
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 04 Sliding Window

Problems about the best contiguous subarray or substring can often be solved in one pass: grow a window on the right, shrink it on the left when it breaks a rule, and keep the best one seen. A monotonic deque extends the idea to window maximums.

<!-- Section diagram: to be added. -->

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Sliding window | ⬜ not-started | Grow on the right, shrink on the left, and track the best window in one pass |
| Monotonic deque | ⬜ not-started | A double-ended queue that keeps candidates in order, so each window's maximum is O(1) |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | ● | Running minimum |  | ⬜ todo |
| 2 | [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | ● | Variable-size window |  | ⬜ todo |
| 3 | [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) | Medium | ● | Variable-size window with counts |  | ⬜ todo |
| 4 | [Permutation in String](https://leetcode.com/problems/permutation-in-string/) | Medium |  | Fixed-size window with counts |  | ⬜ todo |
| 5 | [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) | Hard | ● | Variable-size window, shrink while valid |  | ⬜ todo |
| 6 | [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) | Hard |  | Monotonic deque |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [03 Two Pointers](../03-two-pointers/): two indexes moving through an array to avoid nested loops.

## After this section

- [05 Stack](../05-stack/): last in, first out: matching pairs and the next greater element.
