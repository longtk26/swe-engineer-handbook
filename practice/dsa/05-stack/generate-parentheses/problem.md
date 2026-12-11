---
title: Generate Parentheses
section: 05-stack
level: Medium
core: false
pattern: Backtracking
leetcode: https://leetcode.com/problems/generate-parentheses/
---

# Generate Parentheses

## Problem

You get a number `n`. Return every string made of `n` opening brackets `(` and `n` closing brackets `)` that is balanced: reading left to right, the number of `)` never gets ahead of the number of `(`, and both counts end equal. Each string appears once; the order of the list doesn't matter.

## Examples

1. Input: `n = 2`
   Output: `["(())", "()()"]`

2. Input: `n = 1`
   Output: `["()"]`

3. Input: `n = 3`
   Output: `["((()))", "(()())", "(())()", "()(())", "()()()"]`
   Five strings. `"())(()"` is not one of them: after three characters it has more `)` than `(`.

## Constraints

- 1 ≤ `n` ≤ 8

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
