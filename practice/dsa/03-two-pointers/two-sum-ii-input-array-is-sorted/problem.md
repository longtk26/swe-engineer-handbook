---
title: Two Sum II Input Array Is Sorted
section: 03-two-pointers
level: Medium
core: false
pattern: Two pointers, opposite ends
leetcode: https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/
---

# Two Sum II Input Array Is Sorted

## Problem

You get a list of integers sorted from smallest to largest, and a `target`. Find the two positions whose values add up to `target` and return them as `[i, j]` with `i < j`, **counting positions from 1**. There is always exactly one answer, you can't use a position twice, and you should use only O(1) extra space.

## Examples

1. Input: `numbers = [1, 3, 4, 6, 9, 11], target = 13`
   Output: `[3, 5]`
   4 + 9 = 13; 4 is the 3rd value and 9 the 5th.

2. Input: `numbers = [-5, -2, 0, 4], target = -1`
   Output: `[1, 4]`
   -5 + 4 = -1.

## Constraints

- 2 ≤ length of `numbers` ≤ 3 × 10⁴
- −1000 ≤ each value ≤ 1000
- `numbers` is sorted in non-decreasing order
- Exactly one answer exists

## Follow-up

A hash map solves it in O(n) time and O(n) space. How do you keep O(n) time with O(1) space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
