---
title: Swim in Rising Water
section: 13-advanced-graphs
level: Hard
core: false
pattern: Dijkstra on a grid (minimax)
leetcode: https://leetcode.com/problems/swim-in-rising-water/
---

# Swim in Rising Water

## Problem

An `n × n` grid gives the height of the ground in each cell, and every height from `0` to `n² - 1` appears exactly once. Rain starts at time 0, and at time `t` the water everywhere stands at level `t`. You can swim from a cell to the cell above, below, left or right of it in no time at all, but only when the water covers both: both heights must be at most `t`. You start in the top-left cell. Return the earliest time at which you can reach the bottom-right cell.

## Examples

1. Input: `grid = [[0, 2, 5], [7, 1, 3], [8, 4, 6]]`
   Output: `6`
   The route 0 → 2 → 1 → 4 → 6 never climbs above 6, and the goal itself has height 6, so no route can do better.

2. Input: `grid = [[3, 2], [0, 1]]`
   Output: `3`
   The start cell has height 3, so you can't leave it before time 3. By then every route is open.

## Constraints

- 1 ≤ `n` ≤ 50
- The heights are the numbers `0` to `n² - 1`, each used once

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
