---
title: Last Stone Weight
section: 10-heap-priority-queue
level: Easy
core: false
pattern: Max-heap
leetcode: https://leetcode.com/problems/last-stone-weight/
---

# Last Stone Weight

## Problem

You have a pile of stones, each with a positive whole-number weight, given as the list `stones`. Again and again, take the two heaviest stones and smash them together. If they weigh the same, both are destroyed. If not, the lighter one is destroyed and the heavier one loses that much weight: stones of 3 and 8 leave one stone of 5, which goes back on the pile. Stop when one stone or none is left. Return the weight of the last stone, or `0` if no stone is left.

## Examples

1. Input: `stones = [4, 9, 3, 6]`
   Output: `2`
   9 and 6 leave a 3, so the pile is 4, 3, 3. Then 4 and 3 leave a 1: the pile is 3, 1. Then 3 and 1 leave a 2, the last stone.

2. Input: `stones = [5, 5]`
   Output: `0`
   The two stones weigh the same, so nothing is left.

## Constraints

- 1 ≤ length of `stones` ≤ 30
- 1 ≤ each weight ≤ 1000

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
