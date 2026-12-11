---
title: Permutation in String
section: 04-sliding-window
level: Medium
core: false
pattern: Fixed-size window with counts
leetcode: https://leetcode.com/problems/permutation-in-string/
---

# Permutation in String

## Problem

You get two strings, `s1` and `s2`. Return `true` if some rearrangement of all the letters of `s1` appears in `s2` as a substring (characters next to each other), and `false` otherwise.

## Examples

1. Input: `s1 = "tac"`, `s2 = "xxactyy"`
   Output: `true`
   `"act"` is in `s2` and uses the same letters as `"tac"`.

2. Input: `s1 = "tac"`, `s2 = "txacy"`
   Output: `false`
   The letters `t`, `a` and `c` are all there, but never as three neighbours.

3. Input: `s1 = "aab"`, `s2 = "ababa"`
   Output: `true`
   `"aba"` has two `a`s and one `b`, like `s1`.

## Constraints

- 1 ≤ length of `s1`, length of `s2` ≤ 10⁴
- Both strings hold lowercase English letters only.

## Follow-up

Sorting each window of `s2` and comparing it with sorted `s1` works but is slow. Can you update the window's letter counts in O(1) per step instead?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
