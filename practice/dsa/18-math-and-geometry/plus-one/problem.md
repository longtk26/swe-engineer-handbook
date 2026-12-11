---
title: Plus One
section: 18-math-and-geometry
level: Easy
core: false
pattern: Digits with a carry
leetcode: https://leetcode.com/problems/plus-one/
---

# Plus One

## Problem

A non-negative whole number is stored as a list of its decimal digits, `digits`, most significant first: `[3, 0, 7]` is 307. The list has no leading zeros, except for the number 0 itself, which is `[0]`.

Add 1 to the number and return its digits in the same form.

## Examples

1. Input: `digits = [4, 5, 6]`
   Output: `[4, 5, 7]`

2. Input: `digits = [2, 9, 9]`
   Output: `[3, 0, 0]`
   Both 9s roll over to 0 and the carry lands on the 2.

3. Input: `digits = [9, 9]`
   Output: `[1, 0, 0]`
   The carry runs off the front, so the answer is one digit longer.

## Constraints

- 1 ≤ length of `digits` ≤ 100
- 0 ≤ each digit ≤ 9
- No leading zeros, except in `[0]`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
