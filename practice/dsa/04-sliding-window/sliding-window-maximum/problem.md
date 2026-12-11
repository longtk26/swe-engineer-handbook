---
title: Sliding Window Maximum
section: 04-sliding-window
level: Hard
core: false
pattern: Monotonic deque
leetcode: https://leetcode.com/problems/sliding-window-maximum/
---

# Sliding Window Maximum

## Problem

You get a list of integers `nums` and a window size `k`. A window covering `k` neighbouring items starts at the left end and moves right one position at a time until it reaches the right end. Return the largest value in each window position, from left to right.

## Examples

1. Input: `nums = [2, 7, 3, 1, 5, 4]`, `k = 3`
   Output: `[7, 7, 5, 5]`
   The windows are `[2, 7, 3]`, `[7, 3, 1]`, `[3, 1, 5]` and `[1, 5, 4]`.

2. Input: `nums = [8, 6, 4, 2, 9]`, `k = 3`
   Output: `[8, 6, 9]`

## Constraints

- 1 ≤ length of `nums` ≤ 10⁵
- −10⁴ ≤ each value ≤ 10⁴
- 1 ≤ `k` ≤ length of `nums`

## Follow-up

Taking the maximum of each window is O(n · k). Can you do it in O(n)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
