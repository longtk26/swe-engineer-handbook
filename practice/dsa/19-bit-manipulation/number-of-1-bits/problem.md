---
title: Number of 1 Bits
section: 19-bit-manipulation
level: Easy
core: true
pattern: n & (n - 1)
leetcode: https://leetcode.com/problems/number-of-1-bits/
---

# Number of 1 Bits

## Problem

Write the non-negative integer `n` in binary and return how many of its digits are 1 (this count is also called the Hamming weight or the population count).

Think of `n` as an unsigned 32-bit value: it is passed in as a plain non-negative integer between 0 and 2³² − 1, so a value with the top bit set, such as 2147483648, arrives as that positive number, not as a negative one.

## Examples

1. Input: `n = 13`
   Output: `3`
   13 is `1101` in binary: three 1s.

2. Input: `n = 256`
   Output: `1`
   256 is 2⁸, a 1 followed by eight 0s.

3. Input: `n = 4294967295`
   Output: `32`
   2³² − 1 has all 32 bits set.

## Constraints

- 0 ≤ `n` ≤ 2³² − 1

## Follow-up

If the function is called many times, can the loop run once per 1 bit instead of once per bit?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
