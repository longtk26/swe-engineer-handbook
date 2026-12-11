---
title: Minimum Window Substring
section: 04-sliding-window
level: Hard
core: true
pattern: Variable-size window, shrink while valid
leetcode: https://leetcode.com/problems/minimum-window-substring/
---

# Minimum Window Substring

## Problem

You get two strings, `s` and `t`. Return the shortest substring of `s` (characters next to each other) that contains every character of `t`, **including repeats**: if `t` has two `a`s, the substring needs at least two `a`s. Upper and lower case are different characters. If no substring works, return the empty string `""`. The tests never have two different shortest answers.

## Examples

1. Input: `s = "PLMQKPLMZ"`, `t = "MZK"`
   Output: `"KPLMZ"`
   It is the shortest stretch that holds an `M`, a `Z` and a `K`.

2. Input: `s = "aabxa"`, `t = "aa"`
   Output: `"aa"`

3. Input: `s = "a"`, `t = "aa"`
   Output: `""`
   `s` has only one `a`, and `t` needs two.

## Constraints

- 1 ≤ length of `s`, length of `t` ≤ 10⁵
- Both strings hold upper and lowercase English letters.

## Follow-up

Can you find it in O(m + n) time, where m and n are the lengths of `s` and `t`?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
