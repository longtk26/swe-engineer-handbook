---
title: Min Cost to Connect All Points
section: 13-advanced-graphs
level: Medium
core: true
pattern: Minimum spanning tree (Prim)
leetcode: https://leetcode.com/problems/min-cost-to-connect-all-points/
---

# Min Cost to Connect All Points

## Problem

You get a list of different points on a plane, each written `[x, y]`. A cable between two points costs their Manhattan distance: `|x1 - x2| + |y1 - y2|`. Lay cables so that every point can reach every other point through them, directly or through other points. Return the lowest total cost.

## Examples

1. Input: `points = [[0, 0], [3, 1], [5, 4], [1, 6]]`
   Output: `15`
   Cables (0, 0)–(3, 1) for 4, (3, 1)–(5, 4) for 5 and (5, 4)–(1, 6) for 6 join all four points. No cheaper set does.

2. Input: `points = [[2, 2], [-3, 2], [2, -4]]`
   Output: `11`
   Join (2, 2) to each of the others, for 5 and 6.

3. Input: `points = [[7, -3]]`
   Output: `0`
   One point needs no cable.

## Constraints

- 1 ≤ number of points ≤ 1000
- −10⁶ ≤ `x`, `y` ≤ 10⁶
- All points are different

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
