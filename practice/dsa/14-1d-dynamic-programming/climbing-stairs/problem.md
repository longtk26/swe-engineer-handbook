---
title: Climbing Stairs
section: 14-1d-dynamic-programming
level: Easy
core: true
pattern: DP like Fibonacci
leetcode: https://leetcode.com/problems/climbing-stairs/
---

# Climbing Stairs

## Problem

A staircase has `n` steps and you start at the bottom, below the first step. Each move takes you up either one step or two steps. Return the number of different sequences of moves that end exactly on step `n`. Two sequences count as different when their moves differ in order, so 1 then 2 is not the same as 2 then 1.

## Examples

1. Input: `n = 4`
   Output: `5`
   The sequences are 1+1+1+1, 1+1+2, 1+2+1, 2+1+1 and 2+2.

2. Input: `n = 1`
   Output: `1`
   A single one-step move.

## Constraints

- 1 ≤ `n` ≤ 45

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
