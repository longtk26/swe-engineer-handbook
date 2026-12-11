---
title: Permutations
section: 11-backtracking
level: Medium
core: false
pattern: Permutations
leetcode: https://leetcode.com/problems/permutations/
---

# Permutations

## Problem

You get a list of integers with no repeated values. Return every ordering of all of them: every way to line the values up, each used exactly once. The orderings can come in any order, but the values inside each one must be in the ordering it stands for.

## Examples

1. Input: `nums = [7, 2, 9]`
   Output: `[[7, 2, 9], [7, 9, 2], [2, 7, 9], [2, 9, 7], [9, 7, 2], [9, 2, 7]]`
   3 choices for the first place, 2 for the second, 1 for the last: 3! = 6.

2. Input: `nums = [0]`
   Output: `[[0]]`

## Constraints

- 1 ≤ length of `nums` ≤ 6
- −10 ≤ each value ≤ 10
- All values are different.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
