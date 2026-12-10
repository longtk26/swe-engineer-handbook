---
title: Top K Frequent Elements
section: 02-arrays-and-hashing
level: Medium
core: true
pattern: Bucket sort
leetcode: https://leetcode.com/problems/top-k-frequent-elements/
---

# Top K Frequent Elements

## Problem

You get a list of integers `nums` and a number `k`. Return the `k` values that appear most often, in any order. The answer is always unique: there's never a tie at the cut-off.

## Examples

1. Input: `nums = [4, 4, 4, 6, 6, 9], k = 2`
   Output: `[4, 6]`
   4 appears three times, 6 twice.

2. Input: `nums = [7], k = 1`
   Output: `[7]`

## Constraints

- 1 ≤ length of `nums` ≤ 10⁵
- 1 ≤ `k` ≤ number of distinct values

## Follow-up

Sorting by count takes O(n log n). Can you do it in O(n)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
