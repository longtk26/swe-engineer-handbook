---
title: Missing Number
section: 19-bit-manipulation
level: Easy
core: true
pattern: XOR or sum
leetcode: https://leetcode.com/problems/missing-number/
---

# Missing Number

## Problem

A list `nums` holds `n` different integers, all taken from the `n + 1` values 0, 1, 2, …, n. Exactly one of those values is absent. Return it. Aim for O(n) time and O(1) extra space.

## Examples

1. Input: `nums = [4, 0, 1, 3]`
   Output: `2`
   With 4 numbers, the values come from 0 to 4; 2 is the one not there.

2. Input: `nums = [1, 2]`
   Output: `0`
   The missing value can be 0.

3. Input: `nums = [0, 1, 2, 3, 4, 5]`
   Output: `6`
   It can also be n itself.

## Constraints

- 1 ≤ `n` = length of `nums` ≤ 10⁴
- 0 ≤ each value ≤ `n`, and all values are different.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
