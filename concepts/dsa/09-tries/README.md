---
title: 09 Tries
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 09 Tries

A trie stores words character by character, so all words with the same prefix share a path. It answers 'is there a word starting with…' in time proportional to the prefix, not to the number of words.

![A trie holding car, card, cat, do and dog: car and cat share the path c, ca; card continues below car; dog continues below do; the nodes where a word ends are marked](diagrams/trie-structure.drawio.svg)

Words that start the same share the same nodes, and a word can end on a node that still has children, like `car` above `card`: a flag on the node, not a leaf, marks where a word ends.

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Tries](tries.md) | 📝 draft | A tree of characters where shared prefixes share nodes |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Implement Trie Prefix Tree](https://leetcode.com/problems/implement-trie-prefix-tree/) | Medium | ● | Trie | Each node maps a letter to a child and has an end-of-word flag; all three methods walk one letter at a time. `search` checks the flag at the end, `starts_with` doesn't | ⬜ todo |
| 2 | [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/) | Medium | ● | Trie with wildcard DFS | Same trie; search recursively: a letter follows its one child, a `.` tries every child and succeeds if any branch does. Match only if the pattern ends on a word | ⬜ todo |
| 3 | [Word Search II](https://leetcode.com/problems/word-search-ii/) | Hard | ● | Trie plus backtracking on a grid | Put all words in one trie and DFS from each cell, moving down the trie as you step; stop when the letter isn't a child. Store the word on its end node and clear it when found | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [08 Trees](../08-trees/): binary trees, binary search trees, and recursion over them.

## After this section

- [10 Heap / Priority Queue](../10-heap-priority-queue/): heaps for the smallest or largest item, top k and running medians.
