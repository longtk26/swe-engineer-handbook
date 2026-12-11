---
title: 16 Greedy
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 16 Greedy

A greedy algorithm makes the best-looking choice at each step and never goes back. It is fast and short, but only correct when you can argue that a local choice never blocks the best overall answer; that argument is what interviewers ask for.

![A decision flow: if there is a choice you can make now and never undo, test it with a brute force on small inputs; if no counterexample appears and you can argue it with stays ahead or an exchange argument, use greedy; otherwise use dynamic programming or backtracking](diagrams/greedy-or-dp.drawio.svg)

A greedy rule earns its place only after it survives a brute-force test on small inputs and an argument for why it is always safe; every other path leads to dynamic programming or backtracking.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Greedy algorithms](greedy-algorithms.md) | 📝 draft | When the best local choice is always safe, and how to convince yourself it is |

### Algorithms

| Concept | Status | In one line |
|---|---|---|
| [Kadane's algorithm](kadanes-algorithm.md) | 📝 draft | The best subarray ending here is either this item alone or this item plus the best before it |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) | Medium | ● | Kadane's algorithm | `run = max(x, run + x)`, `best = max(best, run)`: a negative run only drags down what follows, so drop it. Start both at `nums[0]` so an all-negative list returns its largest item. O(n) time, O(1) space | ⬜ todo |
| 2 | [Jump Game](https://leetcode.com/problems/jump-game/) | Medium | ● | Greedy furthest reach | Keep the furthest reachable index, `reach = max(reach, i + nums[i])`; if `i` ever passes `reach`, you're stuck. Every index up to the reach is reachable, so one number is enough. O(n) | ⬜ todo |
| 3 | [Jump Game II](https://leetcode.com/problems/jump-game-ii/) | Medium |  | Greedy by levels | BFS without a queue: the indexes one jump further form a window. Track the current window's end and the furthest reach from inside it; when `i` reaches the end, count a jump and move the end to the furthest reach. Loop only to n − 2 | ⬜ todo |
| 4 | [Gas Station](https://leetcode.com/problems/gas-station/) | Medium |  | Greedy with a running total | If `sum(gas) < sum(cost)`, return −1. Otherwise add `gas[i] − cost[i]` to a tank; when it drops below 0 at `i`, no start up to `i` works, so try `i + 1` with an empty tank. One pass | ⬜ todo |
| 5 | [Hand of Straights](https://leetcode.com/problems/hand-of-straights/) | Medium |  | Greedy with counts | If the hand size isn't a multiple of the group size, false. Count the cards; in sorted order, the smallest value left must start a run: with c copies of it, take c from each of the next group-size values, and fail if one has fewer. O(n log n) | ⬜ todo |
| 6 | [Merge Triplets to Form Target Triplet](https://leetcode.com/problems/merge-triplets-to-form-target-triplet/) | Medium |  | Greedy filtering | Skip every triplet with a value above the target's in the same place (a maximum never comes back down); from the rest, check that each target value appears in its place in some triplet. O(n) | ⬜ todo |
| 7 | [Partition Labels](https://leetcode.com/problems/partition-labels/) | Medium |  | Greedy last occurrence | Record each letter's last index; scan with `end = max(end, last[ch])` and cut a piece when `i == end`. O(n) | ⬜ todo |
| 8 | [Valid Parenthesis String](https://leetcode.com/problems/valid-parenthesis-string/) | Medium |  | Greedy range of open counts | Track `lo` and `hi`, the fewest and most `(` that could be open: `(` adds 1 to both, `)` takes 1 from both, `*` gives `lo − 1` and `hi + 1`. Fail if `hi < 0`, raise `lo` back to 0, and accept if `lo == 0` at the end. O(n) | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [15 2-D Dynamic Programming](../15-2d-dynamic-programming/): dynamic programming over grids, two strings and ranges.

## After this section

- [17 Intervals](../17-intervals/): ranges with a start and an end: merging, overlaps and rooms.
