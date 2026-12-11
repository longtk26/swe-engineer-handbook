---
title: House Robber II
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: Take or skip, circular
leetcode: https://leetcode.com/problems/house-robber-ii/
---

# House Robber II

## Problem

The same as House Robber, but the houses stand in a circle: `nums[i]` is the money in house `i`, and the last house is a neighbour of the first. The thief must never empty two neighbouring houses. Return the largest total they can take.

## Examples

1. Input: `nums = [5, 3, 4, 8]`
   Output: `11`
   Houses 1 and 3 give 3 + 8. Houses 0 and 3 would give 13, but they are neighbours around the circle.

2. Input: `nums = [9, 1, 2]`
   Output: `9`
   With three houses in a circle, every pair is neighbouring, so only one house can be emptied.

## Constraints

- 1 ≤ length of `nums` ≤ 100
- 0 ≤ each amount ≤ 1000

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
