---
title: Evaluate Reverse Polish Notation
section: 05-stack
level: Medium
core: false
pattern: Stack
leetcode: https://leetcode.com/problems/evaluate-reverse-polish-notation/
---

# Evaluate Reverse Polish Notation

## Problem

You get an arithmetic expression as a list of tokens in **postfix** order, also called reverse Polish notation: each operator comes right after its two operands, so no brackets are needed. `["6", "2", "3", "+", "*"]` means `6 * (2 + 3)`. A token is either an integer (possibly negative) or one of `+`, `-`, `*` and `/`. Return the value of the expression as an integer.

Division between two integers rounds **towards zero**: `7 / -2` is `-3`, not `-4`.

## Examples

1. Input: `tokens = ["6", "2", "3", "+", "*"]`
   Output: `30`
   `2 + 3 = 5`, then `6 * 5 = 30`.

2. Input: `tokens = ["9", "4", "-", "3", "/"]`
   Output: `1`
   `9 - 4 = 5`, then `5 / 3` rounds towards zero to `1`.

3. Input: `tokens = ["7", "-2", "/"]`
   Output: `-3`
   `-3.5` rounded towards zero.

## Constraints

- 1 ≤ length of `tokens` ≤ 10⁴
- Each number token is an integer between −200 and 200
- The expression is always valid, never divides by zero, and every value along the way fits in a 32-bit signed integer

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
