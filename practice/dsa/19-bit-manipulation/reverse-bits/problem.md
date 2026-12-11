---
title: Reverse Bits
section: 19-bit-manipulation
level: Easy
core: true
pattern: Shift and mask
leetcode: https://leetcode.com/problems/reverse-bits/
---

# Reverse Bits

## Problem

Treat `n` as exactly 32 bits, with leading zeros filled in. Reverse the order of those 32 bits, so bit 0 swaps with bit 31, bit 1 with bit 30, and so on, and return the number they now form.

Both `n` and the answer are unsigned 32-bit values passed as plain non-negative integers between 0 and 2³² − 1. When the reversed value has its top bit set, return it as a positive number (for example 2147483648), not as a negative one.

## Examples

1. Input: `n = 6`
   Output: `1610612736`
   6 is `000…0110` (29 zeros, then `110`). Reversed, it is `0110…000`, which is 2³⁰ + 2²⁹.

2. Input: `n = 1`
   Output: `2147483648`
   The lowest bit moves to the top: 2³¹.

3. Input: `n = 0`
   Output: `0`

## Constraints

- 0 ≤ `n` ≤ 2³² − 1

## Follow-up

If the function is called many times, how could you make it faster?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
