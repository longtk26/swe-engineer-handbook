---
title: Valid Sudoku
section: 02-arrays-and-hashing
level: Medium
core: false
pattern: Hash set
leetcode: https://leetcode.com/problems/valid-sudoku/
---

# Valid Sudoku

## Problem

You get a 9 × 9 Sudoku board, partly filled: each cell is a digit `"1"` to `"9"` or `"."` for empty. Return `true` if the filled cells break no rule: no digit repeats in a row, in a column, or in any of the nine 3 × 3 boxes. The board doesn't have to be solvable; only the filled cells are checked.

## Examples

1. Input: a board where row 4 holds two 3s
   Output: `false`
   A repeated digit in one row is enough.

2. Input: an empty board
   Output: `true`
   No filled cells, so no rule is broken.

## Constraints

- The board is always 9 × 9
- Each cell is `"1"`–`"9"` or `"."`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
