---
title: Subsets
section: 11-backtracking
level: Medium
core: false
pattern: "Subsets: include or exclude"
leetcode: https://leetcode.com/problems/subsets/
---

# Subsets

## Problem

You get a list of integers with no repeated values. Return every subset of it: every group you can form by keeping some of the values and dropping the rest, including the empty group and the whole list. Each subset appears once. The subsets, and the values inside each one, can be in any order.

## Examples

1. Input: `nums = [5, 1, 9]`
   Output: `[[], [5], [1], [9], [5, 1], [5, 9], [1, 9], [5, 1, 9]]`
   Three values, each kept or dropped: 2 × 2 × 2 = 8 subsets.

2. Input: `nums = [8, -3]`
   Output: `[[], [8], [-3], [8, -3]]`

## Constraints

- 1 ≤ length of `nums` ≤ 10
- −10 ≤ each value ≤ 10
- All values are different.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
