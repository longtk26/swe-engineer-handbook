---
title: Rotate Image
section: 18-math-and-geometry
level: Medium
core: true
pattern: Transpose, then reverse rows
leetcode: https://leetcode.com/problems/rotate-image/
---

# Rotate Image

## Problem

You get a square grid of numbers, `matrix`, with `n` rows and `n` columns. Turn it a quarter turn **clockwise**, the way a picture turns when you rotate it to the right: the top row becomes the right-hand column, the left-hand column becomes the top row, and so on.

Do it **in place**: change `matrix` itself, without building a second grid. Return nothing.

## Examples

1. Input:
   ```
   matrix = [[3, 1, 4],
             [1, 5, 9],
             [2, 6, 5]]
   ```
   Matrix afterwards:
   ```
   [[2, 1, 3],
    [6, 5, 1],
    [5, 9, 4]]
   ```
   The old left column, read from the bottom up (2, 1, 3), is the new top row.

2. Input: `matrix = [[3, 8], [-4, 0]]`
   Matrix afterwards: `[[-4, 3], [0, 8]]`

3. Input: `matrix = [[42]]`
   Matrix afterwards: `[[42]]`. A single cell has nowhere to go.

## Constraints

- 1 ≤ `n` ≤ 20
- −1000 ≤ each value ≤ 1000

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
