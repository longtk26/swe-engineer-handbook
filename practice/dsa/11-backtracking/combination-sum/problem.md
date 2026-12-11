---
title: Combination Sum
section: 11-backtracking
level: Medium
core: true
pattern: Combinations with reuse
leetcode: https://leetcode.com/problems/combination-sum/
---

# Combination Sum

## Problem

You get a list of different positive integers, `candidates`, and a positive `target`. Return every combination of candidates that adds up to `target`. A candidate may be used as many times as you like. Two combinations are the same when they use each value the same number of times, so `[3, 5]` and `[5, 3]` count once. The combinations, and the values inside each one, can be in any order.

## Examples

1. Input: `candidates = [3, 4, 5]`, `target = 8`
   Output: `[[3, 5], [4, 4]]`
   4 is used twice. `[3, 3]` falls short and `[3, 3, 3]` goes over.

2. Input: `candidates = [4, 6]`, `target = 9`
   Output: `[]`
   Every sum of 4s and 6s is even, so 9 can't be reached.

## Constraints

- 1 ≤ length of `candidates` ≤ 30
- 2 ≤ each candidate ≤ 40, and all candidates are different
- 1 ≤ `target` ≤ 40

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
