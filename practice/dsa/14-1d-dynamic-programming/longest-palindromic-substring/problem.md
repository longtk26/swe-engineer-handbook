---
title: Longest Palindromic Substring
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: Expand around the centre
leetcode: https://leetcode.com/problems/longest-palindromic-substring/
---

# Longest Palindromic Substring

## Problem

Given a string `s`, return its longest **substring** (a run of characters next to each other) that reads the same forwards and backwards. Upper and lower case letters are different characters. When several substrings share the longest length, return any one of them.

## Examples

1. Input: `s = "xabacabz"`
   Output: `"bacab"`

2. Input: `s = "ab"`
   Output: `"a"` or `"b"`
   Every single character is a palindrome, and `"ab"` is not one.

## Constraints

- 1 ≤ length of `s` ≤ 1000
- `s` holds only digits and English letters.

## Follow-up

Checking every substring takes O(n³). Can you do it in O(n²) time and O(1) extra space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
