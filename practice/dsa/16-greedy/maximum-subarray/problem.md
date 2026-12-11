---
title: Maximum Subarray
section: 16-greedy
level: Medium
core: true
pattern: Kadane's algorithm
leetcode: https://leetcode.com/problems/maximum-subarray/
---

# Maximum Subarray

## Problem

Given a list of integers `nums`, choose a non-empty **subarray** (a run of items next to each other) with the largest possible sum. Return that sum.

## Examples

1. Input: `nums = [4, -6, 3, -1, 5, -9, 2]`
   Output: `7`
   The run `3, -1, 5`. Adding the 4 in front would also bring in the −6.

2. Input: `nums = [-5, -2, -8]`
   Output: `-2`
   Every item is negative, so the best is the single largest one.

## Constraints

- 1 ≤ length of `nums` ≤ 10⁵
- −10⁴ ≤ each value ≤ 10⁴

## Follow-up

Once the linear solution works, try a divide and conquer one: the best subarray lies in the left half, in the right half, or crosses the middle.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
