---
title: Regular Expression Matching
section: 15-2d-dynamic-programming
level: Hard
core: false
pattern: Two-sequence DP
leetcode: https://leetcode.com/problems/regular-expression-matching/
---

# Regular Expression Matching

## Problem

You get a string `s` and a pattern `p`. The pattern holds letters and two special characters:

- `.` matches any one character.
- `*` matches zero or more copies of the character just before it. `b*` matches `""`, `"b"`, `"bbb"`; `.*` matches any string.

Return `true` if the pattern matches the **whole** of `s`, not just part of it.

## Examples

1. Input: `s = "seee", p = "se*"`
   Output: `true`
   `e*` takes all three `e`s.

2. Input: `s = "cab", p = "c.b"`
   Output: `true`
   `.` matches the `a`.

3. Input: `s = "cab", p = "c*b"`
   Output: `false`
   `c*` can only match `c`s, so nothing matches the `a`.

## Constraints

- 1 ≤ length of `s`, `p` ≤ 20 on LeetCode. The last tests here go up to 30, so that trying every way to share out the characters among the `*`s runs out of time.
- `s` holds only lowercase English letters; `p` holds lowercase English letters, `.` and `*`.
- Every `*` has a letter or `.` just before it.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
