---
title: Binary Search
section: 06-binary-search
level: Easy
core: false
pattern: Binary search
leetcode: https://leetcode.com/problems/binary-search/
---

# Binary Search

## Problem

You get a list of distinct integers sorted from smallest to largest, and a `target`. Return the position of `target` in the list, counting from 0, or `-1` if it isn't there. Your solution must take O(log n) time.

## Examples

1. Input: `nums = [3, 7, 9, 14, 18, 25, 31, 40, 47, 52], target = 31`
   Output: `6`
   31 is the 7th value, at index 6.

2. Input: `nums = [-8, -2, 4, 10], target = 5`
   Output: `-1`
   5 would sit between 4 and 10, but it isn't in the list.

## Constraints

- 1 ≤ length of `nums` ≤ 10⁴
- −10⁴ < each value, `target` < 10⁴
- The values are distinct and sorted in increasing order

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
