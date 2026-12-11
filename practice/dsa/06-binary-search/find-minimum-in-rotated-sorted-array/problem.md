---
title: Find Minimum in Rotated Sorted Array
section: 06-binary-search
level: Medium
core: true
pattern: Binary search, rotated array
leetcode: https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/
---

# Find Minimum in Rotated Sorted Array

## Problem

A list of distinct integers was sorted in increasing order, then rotated: some number of items (possibly none) were moved from the end to the front, keeping their order. For example, `[2, 6, 9, 13, 17, 22]` rotated by two gives `[17, 22, 2, 6, 9, 13]`. Given the rotated list, return its smallest value in O(log n) time.

## Examples

1. Input: `nums = [22, 28, 35, 2, 6, 9, 13, 17]`
   Output: `2`
   The sorted order restarts at 2.

2. Input: `nums = [1, 5, 8, 11]`
   Output: `1`
   Not rotated at all: the smallest value is first.

## Constraints

- 1 ≤ length of `nums` ≤ 5000
- −5000 ≤ each value ≤ 5000
- The values are distinct, and `nums` is a sorted list rotated by 0 to n − 1 places

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
