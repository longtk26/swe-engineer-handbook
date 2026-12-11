---
title: Longest Increasing Path in a Matrix
section: 15-2d-dynamic-programming
level: Hard
core: false
pattern: DFS with memoisation on a grid
leetcode: https://leetcode.com/problems/longest-increasing-path-in-a-matrix/
---

# Longest Increasing Path in a Matrix

## Problem

You get a grid of integers, `matrix`. A path moves from a cell to a neighbour directly above, below, left or right of it, never diagonally and never off the grid, and each step must go to a strictly larger value. Return the number of cells on the longest such path. A single cell is a path of length 1.

## Examples

```
9 1 4
3 2 8
5 6 7
```

1. Input: the grid above
   Output: `7`
   1 → 2 → 3 → 5 → 6 → 7 → 8: from the top middle down to 2, left to 3, down to 5, then right, right and up.

2. Input: `matrix = [[1, 2, 3], [6, 5, 4], [7, 8, 9]]`
   Output: `9`
   The path snakes through every cell in order.

3. Input: `matrix = [[5, 5], [5, 5]]`
   Output: `1`
   Equal values don't count as increasing.

## Constraints

- 1 ≤ rows, columns ≤ 200
- 0 ≤ each value ≤ 2³¹ − 1
- In the tests, no increasing path is longer than 400 cells, so a recursive solution stays under Python's default recursion limit.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
