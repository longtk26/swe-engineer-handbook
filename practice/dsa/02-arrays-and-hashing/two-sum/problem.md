---
title: Two Sum
section: 02-arrays-and-hashing
level: Easy
core: true
pattern: Hash map
leetcode: https://leetcode.com/problems/two-sum/
---

# Two Sum

## Problem

You get a list of integers `nums` and a number `target`. Find the two positions whose values add up to `target`, and return their indexes in any order. There is always exactly one such pair, and you can't use the same position twice.

## Examples

1. Input: `nums = [3, 8, 12, 5], target = 13`
   Output: `[1, 3]`
   8 + 5 = 13.

2. Input: `nums = [5, 5, 2], target = 10`
   Output: `[0, 1]`
   Two different positions can hold the same value.

## Constraints

- 2 ≤ length of `nums` ≤ 10⁴
- −10⁹ ≤ each value, `target` ≤ 10⁹
- Exactly one answer exists

## Follow-up

Can you do better than checking every pair, O(n²)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
