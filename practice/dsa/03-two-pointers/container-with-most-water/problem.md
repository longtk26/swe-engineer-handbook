---
title: Container With Most Water
section: 03-two-pointers
level: Medium
core: true
pattern: Two pointers, move the shorter side
leetcode: https://leetcode.com/problems/container-with-most-water/
---

# Container With Most Water

## Problem

You get a list `height` of vertical lines standing at positions 0, 1, 2, … Pick two lines; together with the ground they form a container, which holds water up to the shorter of the two lines, across the distance between them. Return the largest amount of water any pair can hold, as `min(height[i], height[j]) × (j − i)`.

## Examples

1. Input: `height = [2, 5, 4, 3, 6, 1]`
   Output: `15`
   Lines 5 (position 1) and 6 (position 4): min(5, 6) × 3 = 15.

2. Input: `height = [1, 1]`
   Output: `1`

## Constraints

- 2 ≤ length of `height` ≤ 10⁵
- 0 ≤ each height ≤ 10⁴

## Follow-up

Checking every pair is O(n²). Why is it safe to move only the shorter line inward?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
