---
title: Burst Balloons
section: 15-2d-dynamic-programming
level: Hard
core: false
pattern: Interval DP
leetcode: https://leetcode.com/problems/burst-balloons/
---

# Burst Balloons

## Problem

A row of balloons has a number painted on each one, given as `nums`. You burst them one at a time, in any order you choose, until none are left. Bursting a balloon earns its number times the numbers of its current left and right neighbours. Once a balloon is gone, the balloons on either side of it become neighbours. A missing neighbour at either end of the row counts as `1`. Return the most you can earn in total.

## Examples

1. Input: `nums = [2, 4, 3]`
   Output: `33`
   Burst 4 first: 2 × 4 × 3 = 24, leaving `[2, 3]`. Then 2: 1 × 2 × 3 = 6. Then 3: 1 × 3 × 1 = 3. Total 33.

2. Input: `nums = [6]`
   Output: `6`
   1 × 6 × 1.

3. Input: `nums = [1, 5]`
   Output: `10`
   Burst 1 first: 1 × 1 × 5 = 5, then 5 alone: 5. Bursting 5 first gives only 5 + 1.

## Constraints

- 1 ≤ length of `nums` ≤ 300
- 0 ≤ each number ≤ 100
- A top-down solution recurses about `len(nums)` calls deep, and each level can take more than one stack frame. In Python, raise the limit first: `sys.setrecursionlimit(10_000)`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
