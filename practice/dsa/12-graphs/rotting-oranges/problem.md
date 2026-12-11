---
title: Rotting Oranges
section: 12-graphs
level: Medium
core: false
pattern: Multi-source BFS
leetcode: https://leetcode.com/problems/rotting-oranges/
---

# Rotting Oranges

## Problem

A crate is a grid where each cell is `0` (empty), `1` (a fresh orange) or `2` (a rotten orange). Every minute, each fresh orange that touches a rotten one along a side (up, down, left, right) becomes rotten too. Return how many minutes pass until no fresh orange is left, or `-1` if some fresh orange can never rot.

## Examples

1. Input:
   ```
   grid = [[2,1,0],
           [1,1,0],
           [0,1,1]]
   ```
   Output: `4`
   The rot spreads from the top-left corner and reaches the bottom-right orange in the fourth minute.

2. Input:
   ```
   grid = [[1,1,2],
           [0,0,1],
           [1,0,1]]
   ```
   Output: `-1`
   The orange in the bottom-left corner has no neighbour that can ever rot.

3. Input: `grid = [[0,0],[0,0]]`
   Output: `0`
   No fresh oranges, so no time is needed.

## Constraints

- 1 ≤ number of rows, number of columns ≤ 200 (LeetCode stops at 10; the last tests here are bigger)
- Each cell is `0`, `1` or `2`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
