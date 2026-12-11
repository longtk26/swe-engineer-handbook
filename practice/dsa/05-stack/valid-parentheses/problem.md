---
title: Valid Parentheses
section: 05-stack
level: Easy
core: true
pattern: Stack
leetcode: https://leetcode.com/problems/valid-parentheses/
---

# Valid Parentheses

## Problem

You get a string made only of the bracket characters `(`, `)`, `[`, `]`, `{` and `}`. Return `true` if the brackets are balanced, and `false` otherwise. Balanced means three things: every closing bracket has an opening bracket of the same kind before it, brackets close in the reverse order they were opened (the most recent open one closes first), and no opening bracket is left without its closer.

## Examples

1. Input: `s = "[()]{}"`
   Output: `true`
   `(` closes inside `[`, then `{` opens and closes.

2. Input: `s = "{(})"`
   Output: `false`
   `}` arrives while `(` is still the most recent open bracket.

3. Input: `s = "(("`
   Output: `false`
   Two brackets are still open at the end.

## Constraints

- 1 ≤ length of `s` ≤ 10⁴
- `s` holds only the characters `()[]{}`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
