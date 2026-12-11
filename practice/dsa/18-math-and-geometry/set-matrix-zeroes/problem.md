---
title: Set Matrix Zeroes
section: 18-math-and-geometry
level: Medium
core: true
pattern: In-place markers
leetcode: https://leetcode.com/problems/set-matrix-zeroes/
---

# Set Matrix Zeroes

## Problem

You get a grid of integers, `matrix`, with `m` rows and `n` columns. Wherever the grid **starts out** with a 0, its whole row and its whole column must become 0. Zeros you write along the way don't spread any further.

Change `matrix` in place; return nothing.

## Examples

1. Input:
   ```
   matrix = [[4, 7, 2],
             [5, 0, 9],
             [1, 3, 8]]
   ```
   Matrix afterwards:
   ```
   [[4, 0, 2],
    [0, 0, 0],
    [1, 0, 8]]
   ```

2. Input:
   ```
   matrix = [[6, 2, 0, 5],
             [3, 8, 1, 4],
             [0, 7, 9, 2]]
   ```
   Matrix afterwards:
   ```
   [[0, 0, 0, 0],
    [0, 8, 0, 4],
    [0, 0, 0, 0]]
   ```
   Two zeros clear rows 0 and 2 and columns 0 and 2. Only 8 and 4 survive.

3. Input: `matrix = [[-3]]`
   Matrix afterwards: `[[-3]]`

## Constraints

- 1 ≤ `m`, `n` ≤ 200
- −2³¹ ≤ each value ≤ 2³¹ − 1

## Follow-up

A copy of the grid takes O(m · n) extra space, and a set of zero rows and zero columns takes O(m + n). Can you do it with O(1) extra space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
