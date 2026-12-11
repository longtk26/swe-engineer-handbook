---
title: Find the Duplicate Number
section: 07-linked-list
level: Medium
core: false
pattern: Fast and slow pointers (Floyd)
leetcode: https://leetcode.com/problems/find-the-duplicate-number/
---

# Find the Duplicate Number

## Problem

You get a list of `n + 1` integers, each between 1 and `n`. Exactly one value appears more than once (it may appear many times); return that value. Don't change the list, and use only O(1) extra space.

## Examples

1. Input: `nums = [2, 5, 1, 4, 3, 5]`
   Output: `5`

2. Input: `nums = [2, 2, 2, 2, 2]`
   Output: `2`
   The repeated value can fill most of the list.

3. Input: `nums = [1, 1]`
   Output: `1`

## Constraints

- 1 ≤ `n` ≤ 10⁵
- length of `nums` is `n + 1`
- 1 ≤ each value ≤ `n`
- Only one value repeats

## Follow-up

Sorting changes the list, and a set takes O(n) space. Can you find it in O(n) time and O(1) space without changing the list? Hint: read each value as a pointer to an index.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
