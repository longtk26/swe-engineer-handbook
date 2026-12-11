---
title: Gas Station
section: 16-greedy
level: Medium
core: false
pattern: Greedy with a running total
leetcode: https://leetcode.com/problems/gas-station/
---

# Gas Station

## Problem

There are `n` fuel stops on a loop road, numbered 0 to `n − 1`. At stop `i` you can take on `gas[i]` units of fuel, and driving from stop `i` to the next one (stop `n − 1` leads back to stop 0) burns `cost[i]` units. Your tank holds any amount and starts empty.

Return the stop where you can start and drive the whole loop once, back to the start, without the tank ever dropping below zero. If no start works, return `-1`. When a start exists, it is the only one.

## Examples

1. Input: `gas = [3, 1, 2, 5], cost = [4, 3, 1, 3]`
   Output: `2`
   From stop 2 the tank holds 1 on arrival at stop 3, then 3 at stop 0, then 2 at stop 1, then 0 back at stop 2.

2. Input: `gas = [2, 2, 2], cost = [3, 2, 2]`
   Output: `-1`
   The loop burns 7 units and only 6 are on offer.

## Constraints

- 1 ≤ `n` ≤ 10⁵, and `gas` and `cost` have the same length
- 0 ≤ each value ≤ 10⁴
- If some start works, exactly one does.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
