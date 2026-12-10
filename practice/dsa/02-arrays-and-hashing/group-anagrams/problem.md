---
title: Group Anagrams
section: 02-arrays-and-hashing
level: Medium
core: true
pattern: Frequency counting
leetcode: https://leetcode.com/problems/group-anagrams/
---

# Group Anagrams

## Problem

You get a list of strings. Put strings that are anagrams of each other (the same letters, the same number of times) into the same group, and return the groups. The groups, and the strings inside each group, can be in any order.

## Examples

1. Input: `strs = ["stop", "pots", "cat", "tops", "act", "dog"]`
   Output: `[["stop", "pots", "tops"], ["cat", "act"], ["dog"]]`

2. Input: `strs = [""]`
   Output: `[[""]]`
   An empty string is a group of its own.

## Constraints

- 1 ≤ number of strings ≤ 10⁴
- 0 ≤ length of each string ≤ 100
- Lowercase English letters only

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
