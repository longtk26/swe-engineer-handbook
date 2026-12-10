---
title: Product of Array Except Self
section: 02-arrays-and-hashing
level: Medium
core: true
pattern: Prefix and suffix products
leetcode: https://leetcode.com/problems/product-of-array-except-self/
---

# Product of Array Except Self

## Problem

You get a list of integers `nums`. Return a list where position `i` holds the product of every value in `nums` except `nums[i]`. Do it in O(n) time without using division. Every product fits in a 32-bit integer.

## Examples

1. Input: `nums = [2, 3, 4]`
   Output: `[12, 8, 6]`
   3 × 4, 2 × 4 and 2 × 3.

2. Input: `nums = [0, 4, 5]`
   Output: `[20, 0, 0]`
   Only the position of the zero skips it.

## Constraints

- 2 ≤ length of `nums` ≤ 10⁵
- −30 ≤ each value ≤ 30

## Follow-up

Can you use O(1) extra space, not counting the list you return?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
