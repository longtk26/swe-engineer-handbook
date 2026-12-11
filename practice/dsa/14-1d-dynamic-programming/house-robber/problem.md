---
title: House Robber
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: Take or skip
leetcode: https://leetcode.com/problems/house-robber/
---

# House Robber

## Problem

A row of houses holds some money each: `nums[i]` is the amount in house `i`. A thief may empty any houses they like, but an alarm goes off if two houses next to each other are both emptied. Return the largest total the thief can take without setting off the alarm.

## Examples

1. Input: `nums = [6, 2, 3, 9, 1]`
   Output: `15`
   Take houses 0 and 3: 6 + 9. No two of them are neighbours.

2. Input: `nums = [4, 11, 4]`
   Output: `11`
   The two outer houses give only 8, and taking the middle one rules out both of them.

## Constraints

- 1 ≤ length of `nums` ≤ 100
- 0 ≤ each amount ≤ 400

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
