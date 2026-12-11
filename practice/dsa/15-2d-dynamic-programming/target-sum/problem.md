---
title: Target Sum
section: 15-2d-dynamic-programming
level: Medium
core: false
pattern: 0/1 knapsack (count ways)
leetcode: https://leetcode.com/problems/target-sum/
---

# Target Sum

## Problem

You get a list of non-negative integers `nums` and an integer `target`. Put a `+` or a `-` in front of every number, then add them all up. Return how many of the ways to choose the signs give exactly `target`. Two equal numbers at different positions are different numbers, so swapping their signs gives a different way.

## Examples

1. Input: `nums = [2, 1, 1, 3], target = 1`
   Output: `3`
   `-2 + 1 - 1 + 3`, `-2 - 1 + 1 + 3` and `+2 + 1 + 1 - 3`.

2. Input: `nums = [5], target = -5`
   Output: `1`

3. Input: `nums = [4, 4], target = 1`
   Output: `0`
   The result is always even.

## Constraints

- 1 ≤ length of `nums` ≤ 20 on LeetCode. The last tests here use up to 40 numbers, so that trying all 2ⁿ choices of signs runs out of time.
- 0 ≤ each number ≤ 1000, and their sum is at most 1000.
- −1000 ≤ `target` ≤ 1000

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
