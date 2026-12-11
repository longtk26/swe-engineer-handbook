---
title: Maximum Product Subarray
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: Track both minimum and maximum
leetcode: https://leetcode.com/problems/maximum-product-subarray/
---

# Maximum Product Subarray

## Problem

Given a list of integers `nums`, pick a non-empty **subarray** (a run of items next to each other) whose items, multiplied together, give the largest product. Return that product.

## Examples

1. Input: `nums = [3, -1, 4, -2]`
   Output: `24`
   The whole list: the two negatives cancel out.

2. Input: `nums = [-4, 0, -2, 0]`
   Output: `0`
   Any subarray holding a 0 gives 0, and every other one is a single negative number.

## Constraints

- 1 ≤ length of `nums` ≤ 2 × 10⁴
- −10 ≤ each value ≤ 10
- The product of every subarray fits in a 32-bit signed integer.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
