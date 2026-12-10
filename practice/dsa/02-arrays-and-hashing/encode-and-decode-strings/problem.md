---
title: Encode and Decode Strings
section: 02-arrays-and-hashing
level: Medium
core: true
pattern: Length-prefix encoding
leetcode: https://leetcode.com/problems/encode-and-decode-strings/
free: https://www.lintcode.com/problem/659/
---

# Encode and Decode Strings

## Problem

Write two functions. `encode` turns a list of strings into one string; `decode` turns that string back into the original list. The strings can hold any ASCII character, including whatever separator you might want to use, so splitting on a special character isn't safe.

## Examples

1. Input: `strs = ["hello", "world"]`
   Output: `decode(encode(strs)) == ["hello", "world"]`
   Only the round trip is checked; the encoded format is up to you.

2. Input: `strs = ["a#b", "", "3#x"]`
   Output: `decode(encode(strs)) == ["a#b", "", "3#x"]`
   Empty strings and separator characters must survive.

## Constraints

- 0 ≤ number of strings ≤ 200
- 0 ≤ length of each string ≤ 200
- Any ASCII character

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
