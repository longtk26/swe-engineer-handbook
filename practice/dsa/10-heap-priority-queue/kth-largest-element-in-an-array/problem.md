---
title: Kth Largest Element in an Array
section: 10-heap-priority-queue
level: Medium
core: false
pattern: Heap of size k or quickselect
leetcode: https://leetcode.com/problems/kth-largest-element-in-an-array/
---

# Kth Largest Element in an Array

## Problem

Given a list of integers `nums` and a number `k`, return the value that would sit in position `k` if the list were sorted from largest to smallest, counting from 1. Repeated values each take a position: in `[5, 5, 4]` the 2nd largest is 5, not 4. Try to do it without sorting the whole list.

## Examples

1. Input: `nums = [8, 2, 9, 4, 7], k = 2`
   Output: `8`
   From largest to smallest: 9, 8, 7, 4, 2.

2. Input: `nums = [5, 3, 5, 1, 3, 5], k = 4`
   Output: `3`
   From largest to smallest: 5, 5, 5, 3, 3, 1. The three 5s fill the first three positions.

## Constraints

- 1 ≤ `k` ≤ length of `nums` ≤ 10⁵
- −10⁴ ≤ each value ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
