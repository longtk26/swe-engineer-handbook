---
title: Partition Equal Subset Sum
section: 14-1d-dynamic-programming
level: Medium
core: false
pattern: 0/1 knapsack
leetcode: https://leetcode.com/problems/partition-equal-subset-sum/
---

# Partition Equal Subset Sum

## Problem

Given a list of positive integers `nums`, decide whether you can split all of its items into two groups whose sums are equal. Every item goes into exactly one group. Return `true` or `false`.

## Examples

1. Input: `nums = [3, 1, 5, 9, 4, 2]`
   Output: `true`
   9 + 3 = 12 and 1 + 5 + 4 + 2 = 12.

2. Input: `nums = [2, 3, 7]`
   Output: `false`
   The total is 12, so each group would need 6, and no items add up to 6.

## Constraints

- 1 ≤ length of `nums` ≤ 200
- 1 ≤ each value ≤ 100

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
