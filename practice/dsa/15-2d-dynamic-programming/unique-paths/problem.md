---
title: Unique Paths
section: 15-2d-dynamic-programming
level: Medium
core: true
pattern: Grid DP
leetcode: https://leetcode.com/problems/unique-paths/
---

# Unique Paths

## Problem

A board has `m` rows and `n` columns. A token starts on the top-left square and must reach the bottom-right square. Each move takes it one square to the right or one square down; it can never move left or up. Return how many different routes lead from the start to the goal.

## Examples

1. Input: `m = 3, n = 4`
   Output: `10`
   Every route is 2 moves down and 3 moves right in some order, and there are 10 ways to place the 2 downs among the 5 moves.

2. Input: `m = 4, n = 2`
   Output: `4`
   The single move right can come before the first down, between any two downs, or after the last one.

3. Input: `m = 1, n = 6`
   Output: `1`
   With one row, the only route goes straight right.

## Constraints

- 1 ≤ `m`, `n` ≤ 100
- The answer is at most 2 × 10⁹.

## Follow-up

Can you do it with one row of numbers instead of a full table? And can you find the answer without a table at all?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
