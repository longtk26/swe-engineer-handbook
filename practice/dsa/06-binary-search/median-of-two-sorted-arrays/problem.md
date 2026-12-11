---
title: Median of Two Sorted Arrays
section: 06-binary-search
level: Hard
core: false
pattern: Binary search on a partition
leetcode: https://leetcode.com/problems/median-of-two-sorted-arrays/
---

# Median of Two Sorted Arrays

## Problem

You get two lists of integers, `nums1` (length `m`) and `nums2` (length `n`), each sorted from smallest to largest. Return the median of all `m + n` values taken together: the middle value when the total is odd, or the average of the two middle values when it is even. Aim for O(log(m + n)) time, without merging the lists.

## Examples

1. Input: `nums1 = [1, 4, 9, 15], nums2 = [2, 6, 7, 12, 20]`
   Output: `7.0`
   Together they read 1, 2, 4, 6, 7, 9, 12, 15, 20; the 5th of 9 values is 7.

2. Input: `nums1 = [3, 8], nums2 = [5, 10]`
   Output: `6.5`
   Together: 3, 5, 8, 10. The two middle values are 5 and 8.

## Constraints

- 0 ≤ `m`, `n` ≤ 1000, and 1 ≤ `m + n` ≤ 2000
- −10⁶ ≤ each value ≤ 10⁶
- Answers within 10⁻⁵ of the true median are accepted

## Follow-up

Merging the two lists costs O(m + n). Can you find the answer by binary searching only the shorter list, in O(log min(m, n))?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
