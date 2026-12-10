---
title: 02 Arrays & Hashing
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 02 Arrays & Hashing

Arrays and hash maps sit under almost every other topic. An array gives fast access by index; a hash map gives fast lookup by key. Many brute-force O(n²) solutions become O(n) once you remember what you've already seen in a hash map.

<!-- Section diagram: to be added. -->

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| Arrays and strings | ⬜ not-started | How arrays sit in memory, what each operation costs, and why building strings in a loop is slow |
| Hash maps and sets | ⬜ not-started | Constant-time lookup by key on average, and what can make it slower |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Frequency counting and bucket sort | ⬜ not-started | Count things in a hash map, then group or rank them without a full sort |
| Prefix sums and products | ⬜ not-started | Precompute running totals so each range or 'everything except me' question is O(1) |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) | Easy | ● | Hash set |  | ⬜ todo |
| 2 | [Valid Anagram](https://leetcode.com/problems/valid-anagram/) | Easy | ● | Frequency counting |  | ⬜ todo |
| 3 | [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | ● | Hash map |  | ⬜ todo |
| 4 | [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | ● | Frequency counting |  | ⬜ todo |
| 5 | [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | ● | Bucket sort |  | ⬜ todo |
| 6 | [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) | Medium | ● | Prefix and suffix products |  | ⬜ todo |
| 7 | [Valid Sudoku](https://leetcode.com/problems/valid-sudoku/) | Medium |  | Hash set |  | ⬜ todo |
| 8 | [Encode and Decode Strings](https://leetcode.com/problems/encode-and-decode-strings/) ([free version](https://www.lintcode.com/problem/659/)) | Medium | ● | Length-prefix encoding |  | ⬜ todo |
| 9 | [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | ● | Hash set |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [01 Foundations](../01-foundations/): big-O, recursion, sorting, the language toolkit, and how to solve a problem out loud.

## After this section

- [03 Two Pointers](../03-two-pointers/): two indexes moving through an array to avoid nested loops.
