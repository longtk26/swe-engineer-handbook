---
title: K Closest Points to Origin
section: 10-heap-priority-queue
level: Medium
core: false
pattern: Heap of size k
leetcode: https://leetcode.com/problems/k-closest-points-to-origin/
---

# K Closest Points to Origin

## Problem

You get a list of points on a flat grid, each written `[x, y]`, and a number `k`. Return the `k` points that lie nearest to the origin `(0, 0)`, measured by straight-line distance, √(x² + y²). Return them in any order. The input never has a tie for the last place, so exactly one set of `k` points is right. The same point may appear more than once; each copy counts as its own point.

## Examples

1. Input: `points = [[3, 4], [1, -1], [-2, 2], [0, 5]], k = 2`
   Output: `[[1, -1], [-2, 2]]`
   The squared distances are 25, 2, 8 and 25. The two smallest are 2 and 8.

2. Input: `points = [[-3, -3], [6, 1], [2, -5]], k = 1`
   Output: `[[-3, -3]]`
   The squared distances are 18, 37 and 29.

## Constraints

- 1 ≤ `k` ≤ number of points ≤ 10⁴
- −10⁴ ≤ `x`, `y` ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
