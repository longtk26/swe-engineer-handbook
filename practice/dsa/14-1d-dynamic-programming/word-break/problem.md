---
title: Word Break
section: 14-1d-dynamic-programming
level: Medium
core: true
pattern: 1-D DP over prefixes
leetcode: https://leetcode.com/problems/word-break/
---

# Word Break

## Problem

Given a string `s` and a list of words `word_dict`, decide whether `s` can be cut into pieces so that every piece is one of the words. A word may be used any number of times, and some words may not be used at all. Return `true` or `false`.

## Examples

1. Input: `s = "sunflowerseed", word_dict = ["sun", "flower", "seed", "flow", "sunflower", "ers"]`
   Output: `true`
   `"sunflower"` + `"seed"`, or `"sun"` + `"flower"` + `"seed"`.

2. Input: `s = "applepies", word_dict = ["apple", "pie", "apples"]`
   Output: `false`
   After `"apple"` the rest is `"pies"`, and after `"apples"` the rest is `"ies"`: neither one splits into words.

3. Input: `s = "abab", word_dict = ["ab"]`
   Output: `true`
   The same word twice.

## Constraints

- 1 ≤ length of `s` ≤ 300
- 1 ≤ number of words ≤ 1000
- 1 ≤ length of each word ≤ 20
- `s` and the words hold only lowercase English letters, and the words are distinct.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
