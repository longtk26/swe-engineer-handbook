---
title: Longest Consecutive Sequence
section: 02-arrays-and-hashing
level: Medium
core: true
pattern: Hash set
leetcode: https://leetcode.com/problems/longest-consecutive-sequence/
---

# Longest Consecutive Sequence

## Problem

You get an unsorted list of integers. Return the length of the longest run of consecutive values (like 4, 5, 6, 7) that can be made from them. The values don't need to be next to each other in the list. Aim for O(n) time.

## Examples

1. Input: `nums = [10, 4, 20, 1, 3, 2]`
   Output: `4`
   1, 2, 3, 4.

2. Input: `nums = [1, 2, 2, 3]`
   Output: `3`
   Duplicates don't make a run longer.

## Constraints

- 0 ≤ length of `nums` ≤ 10⁵
- −10⁹ ≤ each value ≤ 10⁹

## Follow-up

Sorting first works in O(n log n). How do you get O(n)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
