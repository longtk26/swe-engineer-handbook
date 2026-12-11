---
title: Spiral Matrix
section: 18-math-and-geometry
level: Medium
core: true
pattern: Shrinking boundaries
leetcode: https://leetcode.com/problems/spiral-matrix/
---

# Spiral Matrix

## Problem

You get a grid of numbers, `matrix`, with `m` rows and `n` columns. Walk it in a clockwise spiral: start at the top-left cell, go right along the top row, down the right-hand column, left along the bottom row, up the left-hand column, then repeat on the smaller ring inside, until every cell is visited once. Return the values in the order you visit them.

## Examples

1. Input:
   ```
   matrix = [[2, 4,  6,  8],
             [1, 3,  5,  7],
             [9, 0, -1, -2]]
   ```
   Output: `[2, 4, 6, 8, 7, -2, -1, 0, 9, 1, 3, 5]`
   The outer ring gives the first ten values; the inner ring is just the middle row's 3 and 5.

2. Input: `matrix = [[3, -1, 4, 1, 5]]`
   Output: `[3, -1, 4, 1, 5]`
   With one row, the walk goes right and stops: there is nothing to come back along.

3. Input: `matrix = [[9], [8], [7], [6]]`
   Output: `[9, 8, 7, 6]`

## Constraints

- 1 ≤ `m`, `n` ≤ 10
- −100 ≤ each value ≤ 100

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
