---
title: Max Area of Island
section: 12-graphs
level: Medium
core: false
pattern: DFS on a grid
leetcode: https://leetcode.com/problems/max-area-of-island/
---

# Max Area of Island

## Problem

You get a grid of numbers: `1` is land and `0` is water. Land cells that touch along a side (not just at a corner) form one island, and an island's area is its number of cells. Return the area of the largest island, or `0` when there's no land at all.

## Examples

1. Input:
   ```
   grid = [[0,1,1,0,0],
           [0,1,0,0,1],
           [1,0,0,1,1],
           [1,1,0,0,1]]
   ```
   Output: `4`
   There are three islands: 3 cells at the top, 4 cells on the right, 3 cells at the bottom left.

2. Input: `grid = [[0,0,0],[0,0,0]]`
   Output: `0`

3. Input: `grid = [[1,0],[0,1]]`
   Output: `1`
   The two cells touch only at a corner, so they are two islands of area 1.

## Constraints

- 1 ≤ number of rows, number of columns ≤ 50
- Each cell is `0` or `1`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
