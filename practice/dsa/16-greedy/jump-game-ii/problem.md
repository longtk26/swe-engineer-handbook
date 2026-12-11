---
title: Jump Game II
section: 16-greedy
level: Medium
core: false
pattern: Greedy by levels
leetcode: https://leetcode.com/problems/jump-game-ii/
---

# Jump Game II

## Problem

You start on index 0 of a list `nums`. From index `i` you may jump forward to any index from `i + 1` to `i + nums[i]`. The last index can always be reached. Return the **fewest** jumps that get you there.

## Examples

1. Input: `nums = [2, 4, 1, 1, 1, 1]`
   Output: `2`
   Jump from 0 to 1, then from 1 straight to 5. Jumping as far as possible first (to index 2) needs 4 jumps.

2. Input: `nums = [1, 1, 1]`
   Output: `2`

## Constraints

- 1 ≤ length of `nums` ≤ 10⁴
- 0 ≤ each value ≤ 1000
- The last index is always reachable from index 0.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
