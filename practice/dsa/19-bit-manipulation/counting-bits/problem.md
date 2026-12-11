---
title: Counting Bits
section: 19-bit-manipulation
level: Easy
core: true
pattern: DP on bits
leetcode: https://leetcode.com/problems/counting-bits/
---

# Counting Bits

## Problem

Given a non-negative integer `n`, return a list of length `n + 1` whose entry at index `i` is the number of 1s in the binary form of `i`, for every `i` from 0 to `n`.

## Examples

1. Input: `n = 4`
   Output: `[0, 1, 1, 2, 1]`
   0 is `0`, 1 is `1`, 2 is `10`, 3 is `11`, 4 is `100`.

2. Input: `n = 7`
   Output: `[0, 1, 1, 2, 1, 2, 2, 3]`
   7 is `111`, the first number with three 1s.

## Constraints

- 0 ≤ `n` ≤ 10⁵

## Follow-up

Counting the bits of each number on its own takes O(n log n). Can you fill the list in O(n), reusing answers you already have, and without a built-in bit-count function?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
