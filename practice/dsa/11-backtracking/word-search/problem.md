---
title: Word Search
section: 11-backtracking
level: Medium
core: true
pattern: Backtracking on a grid
leetcode: https://leetcode.com/problems/word-search/
---

# Word Search

## Problem

You get a grid of letters, `board`, and a string `word`. Return `true` if you can spell `word` by walking through the grid: start on any cell holding the first letter, and step each time to a cell directly above, below, left or right of the current one that holds the next letter. A cell can be used at most once in the same walk. Return `false` otherwise. Letters are case-sensitive.

## Examples

```
C A T S
O R E P
D O G S
```

1. Input: the grid above, `word = "CORE"`
   Output: `true`
   C at the top left, down to O, right to R, right to E.

2. Input: the grid above, `word = "CATSPEG"`
   Output: `true`
   Along the top row to S, down to P, left to E, down to G.

3. Input: the grid above, `word = "SPEED"`
   Output: `false`
   S, P, E can be walked, but no second E touches the first one.

4. Input: `board = [["A", "B"], ["C", "D"]]`, `word = "ABDCA"`
   Output: `false`
   The walk A, B, D, C is fine, but the last A would reuse the starting cell.

## Constraints

- 1 ≤ rows, columns ≤ 6
- 1 ≤ length of `word` ≤ 15
- `board` and `word` hold only English letters, upper or lower case.

## Follow-up

Can you cut the search short on grids where the word can't possibly fit, for example when the grid doesn't hold enough copies of one of its letters?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
