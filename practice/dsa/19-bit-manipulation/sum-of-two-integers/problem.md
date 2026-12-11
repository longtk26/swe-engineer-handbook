---
title: Sum of Two Integers
section: 19-bit-manipulation
level: Medium
core: true
pattern: Add with XOR and carry
leetcode: https://leetcode.com/problems/sum-of-two-integers/
---

# Sum of Two Integers

## Problem

Return `a + b` without using the `+` or `-` operators anywhere in your code (no `sum()` either). The numbers are signed 32-bit integers and can be negative. The true sum always fits in a signed 32-bit integer too, so there is no overflow to handle.

## Examples

1. Input: `a = 7, b = 5`
   Output: `12`

2. Input: `a = -9, b = 4`
   Output: `-5`
   The method has to work for negative numbers, stored in two's complement.

3. Input: `a = 2147483647, b = -2147483648`
   Output: `-1`
   The largest and the smallest 32-bit values.

## Constraints

- −2³¹ ≤ `a`, `b` ≤ 2³¹ − 1
- −2³¹ ≤ `a + b` ≤ 2³¹ − 1

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
