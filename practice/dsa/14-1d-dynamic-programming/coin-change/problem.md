---
title: Coin Change
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: Unbounded knapsack (minimum)
leetcode: https://leetcode.com/problems/coin-change/
---

# Coin Change

## Problem

You have coins of the values in `coins`, as many of each as you like. Return the smallest number of coins whose values add up to exactly `amount`, or `-1` if no mix of coins does. An amount of 0 needs no coins.

## Examples

1. Input: `coins = [2, 5, 10], amount = 27`
   Output: `4`
   10 + 10 + 5 + 2.

2. Input: `coins = [4, 6], amount = 7`
   Output: `-1`
   Every mix of 4s and 6s is even.

3. Input: `coins = [1, 3, 4], amount = 6`
   Output: `2`
   3 + 3. Taking the biggest coin first gives 4 + 1 + 1, one coin too many.

## Constraints

- 1 ≤ length of `coins` ≤ 12
- 1 ≤ each coin ≤ 2³¹ − 1, and the values are distinct
- 0 ≤ `amount` ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
