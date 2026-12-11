---
title: Coin Change II
section: 15-2d-dynamic-programming
level: Medium
core: false
pattern: Unbounded knapsack (count ways)
leetcode: https://leetcode.com/problems/coin-change-ii/
---

# Coin Change II

## Problem

You have coins of the values in `coins`, as many of each as you like. Return the number of different ways to make exactly `amount` from them. Two ways are the same if they use the same number of each coin, whatever the order: 1 + 2 and 2 + 1 count once. If no mix of coins makes `amount`, return `0`. There is exactly one way to make 0: take no coins.

## Examples

1. Input: `amount = 6, coins = [1, 2, 4]`
   Output: `6`
   4 + 2, 4 + 1 + 1, 2 + 2 + 2, 2 + 2 + 1 + 1, 2 + 1 + 1 + 1 + 1, and six 1s.

2. Input: `amount = 7, coins = [2, 4]`
   Output: `0`
   Every mix of 2s and 4s is even.

3. Input: `amount = 0, coins = [5]`
   Output: `1`
   Taking no coins.

## Constraints

- 1 ≤ length of `coins` ≤ 300
- 1 ≤ each coin ≤ 5000, and the values are distinct
- 0 ≤ `amount` ≤ 5000
- The answer fits in a 32-bit signed integer.
- A top-down solution can recurse once per coin taken, up to `amount` calls deep. In Python, raise the limit first: `sys.setrecursionlimit(10_000)`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
