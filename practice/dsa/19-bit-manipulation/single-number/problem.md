---
title: Single Number
section: 19-bit-manipulation
level: Easy
core: false
pattern: XOR cancels pairs
leetcode: https://leetcode.com/problems/single-number/
---

# Single Number

## Problem

You get a non-empty list of integers. Every value in it appears exactly twice, except one value that appears only once. Return that lonely value. Aim for O(n) time and only a fixed amount of extra memory, so no set or dictionary that grows with the input.

## Examples

1. Input: `nums = [7, 3, 7]`
   Output: `3`
   The two 7s form a pair; 3 has no partner.

2. Input: `nums = [4, -2, 9, 4, 9]`
   Output: `-2`
   Negative values work the same way as positive ones.

## Constraints

- 1 ≤ length of `nums` ≤ 3 · 10⁴ (always odd)
- −3 · 10⁴ ≤ each value ≤ 3 · 10⁴
- Exactly one value appears once; every other value appears exactly twice.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
