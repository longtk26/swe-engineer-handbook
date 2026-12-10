---
title: Valid Palindrome
section: 03-two-pointers
level: Easy
core: true
pattern: Two pointers, opposite ends
leetcode: https://leetcode.com/problems/valid-palindrome/
---

# Valid Palindrome

## Problem

You get a string. Ignore every character that isn't an English letter or a digit, and ignore upper and lower case. Return `true` if what's left reads the same forwards and backwards, and `false` otherwise. A string with nothing left is a palindrome.

## Examples

1. Input: `s = "Never odd or even"`
   Output: `true`
   Letters only, lower case: "neveroddoreven", the same both ways.

2. Input: `s = "ab2a"`
   Output: `false`
   "ab2a" backwards is "a2ba".

## Constraints

- 1 ≤ length of `s` ≤ 2 × 10⁵
- `s` holds printable ASCII characters

## Follow-up

Can you do it in O(1) extra space, without building a cleaned copy of the string?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
