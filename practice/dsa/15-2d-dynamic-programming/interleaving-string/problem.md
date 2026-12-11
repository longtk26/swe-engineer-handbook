---
title: Interleaving String
section: 15-2d-dynamic-programming
level: Medium
core: false
pattern: Two-sequence DP
leetcode: https://leetcode.com/problems/interleaving-string/
---

# Interleaving String

## Problem

You get three strings `s1`, `s2` and `s3`. Return `true` if `s3` can be built by shuffling `s1` and `s2` together like two decks of cards: every character of `s1` and of `s2` is used exactly once, and the characters taken from each one keep their original order. Return `false` otherwise.

## Examples

1. Input: `s1 = "dog", s2 = "cat", s3 = "dcoagt"`
   Output: `true`
   Take `d` from `s1`, `c` from `s2`, `o` from `s1`, `a` from `s2`, `g` from `s1`, `t` from `s2`.

2. Input: `s1 = "ab", s2 = "ab", s3 = "abba"`
   Output: `false`
   Whichever string gives the first `ab`, the other one still has `ab` left, which can't make the ending `ba`.

3. Input: `s1 = "", s2 = "", s3 = ""`
   Output: `true`

## Constraints

- 0 ≤ length of `s1`, `s2` ≤ 100
- 0 ≤ length of `s3` ≤ 200
- All three hold only lowercase English letters.

## Follow-up

Can you solve it with extra memory of only O(length of `s2`)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
