---
title: Word Search II
section: 09-tries
level: Hard
core: true
pattern: Trie plus backtracking on a grid
leetcode: https://leetcode.com/problems/word-search-ii/
---

# Word Search II

## Problem

You get a grid of letters, `board`, and a list of different words, `words`. A word can be **traced** on the grid if you can start on a cell with its first letter and step, one letter at a time, to a cell directly above, below, left or right of the current one (not diagonally), spelling the word in order. A single trace may not visit the same cell twice.

Return every word from `words` that can be traced, each one once, in any order.

## Examples

1. Input:
   ```
   board = [["c","a","t"],
            ["o","r","s"],
            ["d","e","n"]]
   words = ["cat","car","cord","rose","star","code","red","dent"]
   ```
   Output: `["cat","car","star","code","red"]` (any order)
   `"star"` goes s → t → a → r, turning back down to the middle. `"cord"` fails because `d` only touches `r` diagonally.

2. Input: `board = [["x","y"],["z","w"]]`, `words = ["xw","yz","xyx"]`
   Output: `[]`
   `"xw"` and `"yz"` would need diagonal steps, and `"xyx"` would have to use the `x` cell twice.

## Constraints

- 1 ≤ number of rows, number of columns ≤ 12
- `board` holds lowercase English letters.
- 1 ≤ length of `words` ≤ 3 × 10⁴
- 1 ≤ length of each word ≤ 10, lowercase English letters
- The words are all different.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
