---
title: Walls and Gates
section: 12-graphs
level: Medium
core: false
pattern: Multi-source BFS
leetcode: https://leetcode.com/problems/walls-and-gates/
free: https://www.lintcode.com/problem/663/
---

# Walls and Gates

## Problem

A floor plan is a grid of numbers: `-1` is a wall, `0` is a gate, and `2147483647` (2³¹ − 1, written `INF` below) is an empty room. Fill each empty room with the number of steps to its **nearest** gate, where a step moves up, down, left or right and never through a wall. A room that can't reach any gate keeps `INF`.

Change `rooms` in place; return nothing.

## Examples

1. Input:
   ```
   rooms = [[INF, -1,   0, INF],
            [INF, INF, INF, -1],
            [  0, -1, INF,  -1],
            [INF, -1, INF, INF]]
   ```
   Rooms afterwards:
   ```
   [[2, -1, 0,  1],
    [1,  2, 1, -1],
    [0, -1, 2, -1],
    [1, -1, 3,  4]]
   ```
   The room at the top left is 2 steps from the gate below it, and 4 steps from the other one: it keeps the smaller distance.

2. Input: `rooms = [[0, INF, INF, INF, 0]]`
   Rooms afterwards: `[[0, 1, 2, 1, 0]]`

3. Input: `rooms = [[INF, -1, 0]]`
   Rooms afterwards: `[[INF, -1, 0]]`
   The wall cuts the room off from the gate.

## Constraints

- 1 ≤ number of rows, number of columns ≤ 250
- Each cell is `-1`, `0` or `2147483647`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
