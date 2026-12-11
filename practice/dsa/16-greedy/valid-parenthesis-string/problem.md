---
title: Valid Parenthesis String
section: 16-greedy
level: Medium
core: false
pattern: Greedy range of open counts
leetcode: https://leetcode.com/problems/valid-parenthesis-string/
---

# Valid Parenthesis String

## Problem

The string `s` holds only `(`, `)` and `*`. Each `*` is a wildcard: you may read it as `(`, as `)`, or as nothing. Return `true` if some reading of the wildcards makes the brackets balanced: every `(` is closed by a later `)`, and every `)` closes an earlier `(`.

## Examples

1. Input: `s = "((*)"`
   Output: `true`
   Read the `*` as `)`: `(())`.

2. Input: `s = ")*("`
   Output: `false`
   The first `)` has nothing before it to close.

## Constraints

- 1 ≤ length of `s` ≤ 100
- Each character is `(`, `)` or `*`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
