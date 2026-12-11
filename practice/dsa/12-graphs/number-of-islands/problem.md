---
title: Number of Islands
section: 12-graphs
level: Medium
core: true
pattern: DFS or BFS on a grid
leetcode: https://leetcode.com/problems/number-of-islands/
---

# Number of Islands

## Problem

You get a map as a grid of strings: `"1"` is land and `"0"` is water. Two land cells belong to the same island when they touch along a side (up, down, left or right); touching only at a corner doesn't count. Everything outside the grid is water. Return how many separate islands the map has.

## Examples

1. Input:
   ```
   grid = [["1","1","0","0","1"],
           ["1","0","0","1","1"],
           ["0","0","1","0","0"],
           ["1","0","0","0","1"]]
   ```
   Output: `5`
   The top-left three cells form one island and the top-right three another. The middle cell and the two bottom corners are islands of one cell each.

2. Input:
   ```
   grid = [["1","1","1"],
           ["1","0","1"],
           ["1","1","1"]]
   ```
   Output: `1`
   The ring is one island: the water in the middle doesn't split it.

3. Input: `grid = [["0"]]`
   Output: `0`

## Constraints

- 1 ≤ number of rows, number of columns ≤ 300
- Each cell is `"0"` or `"1"`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
