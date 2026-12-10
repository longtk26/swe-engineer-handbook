---
title: 3Sum
section: 03-two-pointers
level: Medium
core: true
pattern: Sort, then two pointers
leetcode: https://leetcode.com/problems/3sum/
---

# 3Sum

## Problem

You get a list of integers. Return every **different** triplet of values from three different positions that adds up to 0. Two triplets with the same values count once, whatever positions they came from. The triplets, and the values inside each one, can be in any order.

## Examples

1. Input: `nums = [-2, 0, 1, 1, 2]`
   Output: `[[-2, 0, 2], [-2, 1, 1]]`

2. Input: `nums = [0, 0, 0, 0]`
   Output: `[[0, 0, 0]]`
   Four zeros give the same triplet many ways; it counts once.

## Constraints

- 3 ≤ length of `nums` ≤ 3000
- −10⁵ ≤ each value ≤ 10⁵

## Follow-up

Trying every triple is O(n³). How do you get O(n²), and how do you avoid repeated triplets without a set?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
