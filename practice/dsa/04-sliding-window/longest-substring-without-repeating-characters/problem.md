---
title: Longest Substring Without Repeating Characters
section: 04-sliding-window
level: Medium
core: true
pattern: Variable-size window
leetcode: https://leetcode.com/problems/longest-substring-without-repeating-characters/
---

# Longest Substring Without Repeating Characters

## Problem

You get a string. Find its longest **substring** (a run of characters next to each other, not a pick of scattered ones) in which no character appears twice, and return that substring's length.

## Examples

1. Input: `s = "abcbdea"`
   Output: `5`
   `"cbdea"` has five different characters. Adding the `b` before it, or the `a` after it, would repeat a character.

2. Input: `s = "zzzz"`
   Output: `1`

3. Input: `s = "a1 b2!a"`
   Output: `6`
   Digits, spaces and symbols are characters too: `"1 b2!a"` has no repeats.

## Constraints

- 0 ≤ length of `s` ≤ 5 × 10⁴
- `s` holds English letters, digits, symbols and spaces.

## Follow-up

Checking every substring is O(n³), or O(n²) if you grow each one with a set. Can you do it in one pass, O(n)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
