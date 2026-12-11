---
title: Implement Trie Prefix Tree
section: 09-tries
level: Medium
core: true
pattern: Trie
leetcode: https://leetcode.com/problems/implement-trie-prefix-tree/
---

# Implement Trie Prefix Tree

## Problem

Write a class `Trie` that stores words and answers two kinds of question about them: is this exact word stored, and does any stored word begin with these letters? It has these methods:

- `Trie()` makes an empty trie.
- `insert(word)` stores `word`. Storing the same word twice changes nothing.
- `search(word)` returns `true` if `word` itself was stored, and `false` otherwise. Being the start of a longer stored word is not enough.
- `starts_with(prefix)` returns `true` if at least one stored word begins with `prefix` (`startsWith` in TypeScript). A stored word counts as beginning with itself.

## Examples

1. Calls: `Trie()`, `insert("tree")`, `search("tree")`, `search("tre")`, `starts_with("tre")`, `insert("tre")`, `search("tre")`
   Results: `null`, `null`, `true`, `false`, `true`, `null`, `true`
   `"tre"` is only the start of `"tree"` until it is inserted as a word of its own.

2. Calls: `Trie()`, `insert("pin")`, `insert("pine")`, `starts_with("pi")`, `search("pi")`, `search("pine")`, `starts_with("pines")`, `search("pint")`
   Results: `null`, `null`, `null`, `true`, `false`, `true`, `false`, `false`
   No stored word is as long as `"pines"`, so nothing can begin with it.

## Constraints

- 1 ≤ length of `word` and `prefix` ≤ 2000
- `word` and `prefix` hold lowercase English letters only.
- At most 3 × 10⁴ calls in total

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
