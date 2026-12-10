---
title: Trapping Rain Water
section: 03-two-pointers
level: Hard
core: false
pattern: Two pointers with running maximums
leetcode: https://leetcode.com/problems/trapping-rain-water/
---

# Trapping Rain Water

## Problem

You get a list of non-negative integers: the heights of bars of width 1 standing side by side. After rain, water collects in the dips between bars. Return the total amount of water trapped. The water above a bar rises to the lower of the tallest bar on its left and the tallest bar on its right.

## Examples

1. Input: `height = [3, 0, 2, 0, 4]`
   Output: `7`
   3 units above position 1, 1 above position 2, 3 above position 3.

2. Input: `height = [1, 2, 3]`
   Output: `0`
   Nothing can hold water on a rising slope.

## Constraints

- 1 ≤ length of `height` ≤ 2 × 10⁴
- 0 ≤ each height ≤ 10⁵

## Follow-up

Two extra arrays of running maximums give O(n) time and O(n) space. Can you do it in O(1) space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
