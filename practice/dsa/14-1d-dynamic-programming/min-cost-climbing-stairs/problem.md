---
title: Min Cost Climbing Stairs
section: 14-1d-dynamic-programming
level: Easy
core: false
pattern: 1-D DP
leetcode: https://leetcode.com/problems/min-cost-climbing-stairs/
---

# Min Cost Climbing Stairs

## Problem

A staircase has one step per entry of `cost`, and `cost[i]` is the fee for leaving step `i`. You may begin on step 0 or on step 1 for free. From step `i` you pay `cost[i]` and move up either one or two steps. The goal is the landing just past the last step. Return the smallest total fee to reach it.

## Examples

1. Input: `cost = [4, 7, 2, 6]`
   Output: `6`
   Begin on step 0, pay 4 and move two steps to step 2, then pay 2 and move two steps past the end.

2. Input: `cost = [3, 0, 3, 0, 3]`
   Output: `0`
   Begin on step 1, move two steps to step 3, then two more past the end. Both fees are 0.

## Constraints

- 2 ≤ length of `cost` ≤ 1000
- 0 ≤ each fee ≤ 999

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
