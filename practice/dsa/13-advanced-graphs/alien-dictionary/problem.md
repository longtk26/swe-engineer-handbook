---
title: Alien Dictionary
section: 13-advanced-graphs
level: Hard
core: true
pattern: Topological sort
leetcode: https://leetcode.com/problems/alien-dictionary/
free: https://www.lintcode.com/problem/892/
---

# Alien Dictionary

## Problem

An alien language writes with lowercase English letters, but its alphabet puts them in a different, unknown order. You get a list of `words` that is sorted by that alphabet, the way a dictionary is sorted: two words are compared at the first position where they differ, and a word that is a prefix of another comes before it. Return a string that holds every letter appearing in the words, once each, in an order that agrees with the list. If no alphabet can produce the list, return `""`. When several orders agree, any of them is accepted; LintCode's version asks for the one that is first in normal alphabetical order, and that one is accepted here too.

## Examples

1. Input: `words = ["tk", "tz", "kz", "kq", "zq"]`
   Output: `"tkzq"`
   "tk" before "tz" gives k before z; "tz" before "kz" gives t before k; "kz" before "kq" gives z before q. That fixes the whole order.

2. Input: `words = ["cx", "cy", "b"]`
   Output: `"cxyb"` (or any of `"cbxy"`, `"cxby"`, `"xcby"`, `"xcyb"`, `"xycb"`)
   The list only says x comes before y and c before b.

3. Input: `words = ["face", "fa"]`
   Output: `""`
   "fa" is a prefix of "face", so it would have to come first.

## Constraints

- 1 ≤ number of words ≤ 100
- 1 ≤ length of each word ≤ 100
- Words use only lowercase English letters

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
