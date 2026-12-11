---
title: Happy Number
section: 18-math-and-geometry
level: Easy
core: false
pattern: Cycle detection
leetcode: https://leetcode.com/problems/happy-number/
---

# Happy Number

## Problem

Take a positive integer `n` and replace it with the sum of the squares of its digits. Keep doing that. If the number ever becomes 1, `n` is **happy**. If it never does, the numbers go round a loop forever, and `n` is not happy.

Return `true` if `n` is happy, `false` otherwise.

## Examples

1. Input: `n = 28`
   Output: `true`
   2² + 8² = 68, then 6² + 8² = 100, then 1² + 0² + 0² = 1.

2. Input: `n = 4`
   Output: `false`
   4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4: back where it started, and 1 never comes up.

3. Input: `n = 1`
   Output: `true`. It is already 1.

## Constraints

- 1 ≤ `n` ≤ 2³¹ − 1

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
