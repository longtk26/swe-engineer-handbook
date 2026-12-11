---
title: Pacific Atlantic Water Flow
section: 12-graphs
level: Medium
core: true
pattern: DFS from the borders
leetcode: https://leetcode.com/problems/pacific-atlantic-water-flow/
---

# Pacific Atlantic Water Flow

## Problem

An island is drawn as a grid of heights, `heights[r][c]`. The Pacific Ocean lies along the top and left edges of the grid, and the Atlantic Ocean along the bottom and right edges. When rain falls on a cell, the water can move to a side neighbour (up, down, left, right) whose height is **lower or equal**. A cell on an edge drains straight into the ocean on that side.

Return the coordinates `[r, c]` of every cell from which rain can reach **both** oceans, in any order.

## Examples

1. Input:
   ```
   heights = [[2,3,4],
              [1,5,3],
              [0,2,1]]
   ```
   Output: `[[0,0],[0,1],[0,2],[1,0],[1,1],[2,0],[2,1]]` (any order)
   The cell with height 5 drains left to 1 and on to the Pacific, and down to 2 and on to the Atlantic. Cell `[1,2]` (height 3) reaches the Atlantic directly, but its only lower neighbour, 1 below it, is a dead end for the Pacific.

2. Input: `heights = [[7]]`
   Output: `[[0,0]]`
   One cell touches all four edges.

3. Input: `heights = [[1,2,3,4]]`
   Output: `[[0,0],[0,1],[0,2],[0,3]]` (any order)
   In a single row, every cell touches the top edge (Pacific) and the bottom edge (Atlantic).

## Constraints

- 1 ≤ number of rows, number of columns ≤ 200
- 0 ≤ each height ≤ 10⁵

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
