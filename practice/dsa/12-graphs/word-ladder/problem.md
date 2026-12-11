---
title: Word Ladder
section: 12-graphs
level: Hard
core: false
pattern: BFS shortest path
leetcode: https://leetcode.com/problems/word-ladder/
---

# Word Ladder

## Problem

You get a start word `begin_word`, a target word `end_word`, and a list of allowed words `word_list`, all of the same length. A ladder goes from `begin_word` to `end_word` by changing exactly one letter at each step, and every word after the start must be in `word_list` (the start word doesn't have to be). Return the number of words in the **shortest** ladder, counting both ends, or `0` if no ladder exists.

## Examples

1. Input: `begin_word = "lead"`, `end_word = "gold"`, `word_list = ["load","goad","gold","lord","lead","toad"]`
   Output: `4`
   lead → load → goad → gold.

2. Input: `begin_word = "cold"`, `end_word = "warm"`, `word_list = ["cord","card","ward","worm","word","wore"]`
   Output: `0`
   `"warm"` isn't in the list, so no ladder can end there.

3. Input: `begin_word = "cat"`, `end_word = "dog"`, `word_list = ["cot","dog","cut"]`
   Output: `0`
   `"dog"` is in the list, but no chain of one-letter changes reaches it.

## Constraints

- 1 ≤ word length ≤ 10
- `begin_word` ≠ `end_word`
- 1 ≤ length of `word_list` ≤ 5000; the words in it are all different.
- All words are lowercase English letters.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
