---
title: N Queens
section: 11-backtracking
level: Hard
core: false
pattern: Backtracking with constraints
leetcode: https://leetcode.com/problems/n-queens/
---

# N Queens

## Problem

A chess queen attacks every square in its row, its column and both of its diagonals. You get a number `n`. Return every way to put `n` queens on an `n` × `n` board so that no queen attacks another. Write each board as a list of `n` strings, one per row from top to bottom, with `Q` for a queen and `.` for an empty square. The boards can be in any order; the rows inside a board must stay in order.

## Examples

1. Input: `n = 3`
   Output: `[]`
   With the top queen in a corner, the second and third rows have one safe square each, and those two squares share a diagonal. With the top queen in the middle, the second row has no safe square at all. Three queens never fit.

2. Input: `n = 5`
   Output: 10 boards. One of them is `["Q....", "..Q..", "....Q", ".Q...", "...Q."]`:

   ```
   Q . . . .
   . . Q . .
   . . . . Q
   . Q . . .
   . . . Q .
   ```

   Every row and every column holds one queen, and no two queens share a diagonal.

## Constraints

- 1 ≤ `n` ≤ 9

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
