---
title: Jump Game
section: 16-greedy
level: Medium
core: true
pattern: Greedy furthest reach
leetcode: https://leetcode.com/problems/jump-game/
---

# Jump Game

## Problem

You stand on index 0 of a list `nums`. The value at each index is the **longest** jump you may make from there: from index `i` you can move to any index from `i + 1` to `i + nums[i]`. Return `true` if you can get to the last index, and `false` if not.

## Examples

1. Input: `nums = [1, 3, 0, 0, 2, 0]`
   Output: `true`
   Jump from 0 to 1, from 1 to 4, and from 4 to 5.

2. Input: `nums = [2, 1, 0, 3]`
   Output: `false`
   Indexes 1 and 2 are reachable, but neither gets past index 2, which holds a 0.

## Constraints

- 1 ≤ length of `nums` ≤ 10⁴
- 0 ≤ each value ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
