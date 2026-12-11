---
title: Multiply Strings
section: 18-math-and-geometry
level: Medium
core: false
pattern: Long multiplication
leetcode: https://leetcode.com/problems/multiply-strings/
---

# Multiply Strings

## Problem

Two non-negative whole numbers are given as strings of decimal digits, `num1` and `num2`. Return their product, also as a string of digits.

The numbers can be up to 200 digits long, far beyond any built-in integer type of fixed size, so don't turn the whole strings into numbers: work digit by digit (and don't use a big-integer library).

## Examples

1. Input: `num1 = "13", num2 = "47"`
   Output: `"611"`

2. Input: `num1 = "999", num2 = "999"`
   Output: `"998001"`

3. Input: `num1 = "0", num2 = "52345"`
   Output: `"0"`
   A zero factor gives `"0"`, not `"00000"`.

## Constraints

- 1 ≤ length of `num1`, `num2` ≤ 200
- Both are digits only, with no leading zeros except for the number 0 itself

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
