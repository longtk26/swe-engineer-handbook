---
title: Longest Increasing Subsequence
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: 1-D DP or patience sorting
leetcode: https://leetcode.com/problems/longest-increasing-subsequence/
---

# Longest Increasing Subsequence

## Problem

Given a list of integers `nums`, return the length of its longest **strictly increasing subsequence**. A subsequence keeps some of the items, in their original order, and drops the rest; the kept items don't have to sit next to each other. Strictly increasing means each kept item is bigger than the one before it, so equal values can't both be kept.

## Examples

1. Input: `nums = [4, 1, 6, 2, 7, 3, 8]`
   Output: `4`
   For example 1, 2, 3, 8 or 4, 6, 7, 8.

2. Input: `nums = [5, 5, 5]`
   Output: `1`

## Constraints

- 1 ≤ length of `nums` ≤ 2500
- −10⁴ ≤ each value ≤ 10⁴

## Follow-up

An O(n²) solution passes. Can you find one in O(n log n)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
