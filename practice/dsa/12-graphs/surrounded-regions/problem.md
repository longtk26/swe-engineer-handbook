---
title: Surrounded Regions
section: 12-graphs
level: Medium
core: false
pattern: DFS from the borders
leetcode: https://leetcode.com/problems/surrounded-regions/
---

# Surrounded Regions

## Problem

You get a board of `"X"` and `"O"` cells. `"O"` cells that touch along a side form a region. A region is **captured** when none of its cells lies on the edge of the board: then all of its cells turn into `"X"`. Regions that reach the edge stay as they are.

Change `board` in place; return nothing.

## Examples

1. Input:
   ```
   board = [["X","X","X","X"],
            ["X","O","O","X"],
            ["X","X","O","X"],
            ["X","O","X","X"],
            ["X","X","O","X"]]
   ```
   Board afterwards:
   ```
   [["X","X","X","X"],
    ["X","X","X","X"],
    ["X","X","X","X"],
    ["X","X","X","X"],
    ["X","X","O","X"]]
   ```
   The three `"O"` cells near the top and the lone one in the fourth row are all enclosed. The `"O"` on the bottom edge stays.

2. Input:
   ```
   board = [["O","O","O"],
            ["O","X","O"],
            ["O","O","O"]]
   ```
   Board afterwards: unchanged. The ring of `"O"` lies on the edge.

3. Input: `board = [["O"]]`
   Board afterwards: `[["O"]]`

## Constraints

- 1 ≤ number of rows, number of columns ≤ 200
- Each cell is `"X"` or `"O"`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
