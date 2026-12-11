---
title: Design Add and Search Words Data Structure
section: 09-tries
level: Medium
core: true
pattern: Trie with wildcard DFS
leetcode: https://leetcode.com/problems/design-add-and-search-words-data-structure/
---

# Design Add and Search Words Data Structure

## Problem

Write a class `WordDictionary` that stores words and looks them up by a pattern. In a pattern, a dot `.` stands for any single letter; every other character must match exactly. It has these methods:

- `WordDictionary()` makes an empty dictionary.
- `add_word(word)` stores `word` (`addWord` in TypeScript).
- `search(pattern)` returns `true` if some stored word matches the whole pattern: the same length, and the same letter wherever the pattern has a letter. Otherwise it returns `false`.

## Examples

1. Calls: `WordDictionary()`, `add_word("bat")`, `add_word("bad")`, `add_word("cat")`, `search("ba.")`, `search(".at")`, `search("b..")`, `search("c.d")`, `search("ba")`
   Results: `null`, `null`, `null`, `null`, `true`, `true`, `true`, `false`, `false`
   `"c.d"` would need a word like `"cad"`, which isn't stored. `"ba"` is too short to match a three-letter word.

2. Calls: `WordDictionary()`, `search(".")`, `add_word("a")`, `search(".")`, `search("..")`, `search("a")`
   Results: `null`, `false`, `null`, `true`, `false`, `true`
   A dot still needs a letter to match, so `"."` fails on an empty dictionary.

## Constraints

- 1 ≤ length of `word` and `pattern` ≤ 25
- `word` holds lowercase English letters; `pattern` holds lowercase English letters and dots.
- A pattern has at most 2 dots.
- At most 10⁴ calls in total

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
