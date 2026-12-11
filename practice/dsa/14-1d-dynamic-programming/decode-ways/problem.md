---
title: Decode Ways
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: 1-D DP over prefixes
leetcode: https://leetcode.com/problems/decode-ways/
---

# Decode Ways

## Problem

A message of capital letters was turned into digits with A = 1, B = 2, …, Z = 26, and the digits were written next to each other with no separators. Given the digit string `s`, count the ways to split it back into letters. Each piece must be a number from 1 to 26 written without a leading zero: `"7"` and `"17"` are valid pieces, `"07"`, `"0"` and `"27"` are not. Return `0` if there is no valid split.

## Examples

1. Input: `s = "1213"`
   Output: `5`
   1 2 1 3, 12 1 3, 1 21 3, 1 2 13 and 12 13.

2. Input: `s = "305"`
   Output: `0`
   The `0` can't stand alone, and neither `"30"` nor `"05"` is a valid piece.

3. Input: `s = "2101"`
   Output: `1`
   Only 2 10 1 works: every other split leaves a `0` alone or starts a piece with it.

## Constraints

- 1 ≤ length of `s` ≤ 100
- `s` holds only digits and may start with `0`.
- The answer fits in a 32-bit signed integer.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
