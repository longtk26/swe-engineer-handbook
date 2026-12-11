---
title: Search a 2D Matrix
section: 06-binary-search
level: Medium
core: false
pattern: Binary search on a flattened matrix
leetcode: https://leetcode.com/problems/search-a-2d-matrix/
---

# Search a 2D Matrix

## Problem

You get a grid of integers with `m` rows and `n` columns. Each row is sorted from left to right, and the first value of every row is bigger than the last value of the row above it. Return `true` if `target` appears anywhere in the grid, `false` otherwise. Aim for O(log(m · n)) time.

## Examples

1. Input: `matrix = [[2, 4, 7], [10, 13, 15], [21, 30, 34]], target = 13`
   Output: `true`
   13 is in the middle row.

2. Input: `matrix = [[2, 4, 7], [10, 13, 15], [21, 30, 34]], target = 8`
   Output: `false`
   8 would fall between the end of the first row (7) and the start of the second (10).

## Constraints

- 1 ≤ `m`, `n` ≤ 100
- −10⁴ ≤ each value, `target` ≤ 10⁴
- Rows are sorted, and each row starts above where the previous one ends

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
