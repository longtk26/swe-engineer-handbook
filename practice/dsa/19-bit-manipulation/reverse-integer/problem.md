---
title: Reverse Integer
section: 19-bit-manipulation
level: Medium
core: false
pattern: Digits with an overflow check
leetcode: https://leetcode.com/problems/reverse-integer/
---

# Reverse Integer

## Problem

Given a signed 32-bit integer `x`, write its decimal digits in the opposite order and keep its sign. Leading zeros in the result disappear, so 1200 becomes 21. If the reversed number falls outside the signed 32-bit range, from −2³¹ to 2³¹ − 1, return `0` instead.

Pretend the machine only has 32-bit integers: you can't hold a value outside that range, not even for a moment, so the check has to happen before a step would go out of range.

## Examples

1. Input: `x = 1234`
   Output: `4321`

2. Input: `x = -560`
   Output: `-65`
   The sign stays in front; the trailing zero becomes a leading zero and is dropped.

3. Input: `x = 1563847412`
   Output: `0`
   Reversed, it would be 2147483651, just above 2³¹ − 1 = 2147483647.

## Constraints

- −2³¹ ≤ `x` ≤ 2³¹ − 1

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
