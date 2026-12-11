---
title: Search in Rotated Sorted Array
section: 06-binary-search
level: Medium
core: true
pattern: Binary search, rotated array
leetcode: https://leetcode.com/problems/search-in-rotated-sorted-array/
---

# Search in Rotated Sorted Array

## Problem

You get a list of distinct integers that was sorted in increasing order and then rotated by an unknown amount: a block from the end was moved to the front, so the list reads as two increasing runs, the second made of smaller values. Return the index of `target` in the list, or `-1` if it isn't there. Your solution must take O(log n) time.

## Examples

1. Input: `nums = [22, 28, 35, 2, 6, 9, 13, 17], target = 9`
   Output: `5`
   9 is in the second run, at index 5.

2. Input: `nums = [22, 28, 35, 2, 6, 9, 13, 17], target = 20`
   Output: `-1`
   20 would fall between 17 and 22, but it isn't there.

## Constraints

- 1 ≤ length of `nums` ≤ 5000
- −10⁴ ≤ each value, `target` ≤ 10⁴
- The values are distinct, and `nums` is a sorted list rotated by 0 to n − 1 places

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
