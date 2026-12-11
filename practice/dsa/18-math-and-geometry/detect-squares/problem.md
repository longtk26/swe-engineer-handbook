---
title: Detect Squares
section: 18-math-and-geometry
level: Medium
core: false
pattern: Hash map of points
leetcode: https://leetcode.com/problems/detect-squares/
---

# Detect Squares

## Problem

Write a class `DetectSquares` that collects points on a grid and answers questions about squares:

- `DetectSquares()` starts with no points.
- `add(point)` stores `point = [x, y]`. The same point can be added many times; each copy counts separately.
- `count(point)` takes a query point `[x, y]` and returns how many ways you can pick **three stored points** that, together with the query point, form the four corners of a square with **sides parallel to the axes** and **an area greater than 0**. Picking a different copy of a duplicated point counts as a different way.

The query point is not stored by `count`.

## Examples

1. Calls: `DetectSquares()`, `add([2, 6])`, `add([5, 6])`, `add([5, 3])`, `add([8, 6])`, `add([8, 3])`, `count([2, 3])`, `count([5, 0])`, `count([5, 3])`
   Results: `null`, `null`, `null`, `null`, `null`, `null`, `1`, `0`, `1`
   From (2, 3) the square of side 3 uses (2, 6), (5, 6) and (5, 3). Nothing stored sits on row y = 0, so (5, 0) has no square. From (5, 3), the square to the right uses (5, 6), (8, 6) and (8, 3); the one to the left would need (2, 3), which isn't stored.

2. Calls: `DetectSquares()`, `add([5, 5])`, `add([5, 8])`, `add([8, 5])`, `add([8, 8])`, `count([5, 5])`, `add([5, 8])`, `add([8, 5])`, `count([5, 5])`
   Results: `null`, `null`, `null`, `null`, `null`, `1`, `null`, `null`, `4`
   After the second copies of (5, 8) and (8, 5), there are 2 × 2 × 1 = 4 ways to pick the other three corners.

3. Calls: `DetectSquares()`, `add([4, 4])`, `add([4, 4])`, `add([4, 4])`, `count([4, 4])`
   Results: `null`, `null`, `null`, `null`, `0`
   All four corners in one place make a square of area 0, which doesn't count.

## Constraints

- `point.length == 2`
- 0 ≤ `x`, `y` ≤ 1000
- At most 3000 calls to `add` and `count` in total

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
