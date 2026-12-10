---
title: 02 Arrays & Hashing
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 02 Arrays & Hashing

Arrays and hash maps sit under almost every other topic. An array gives fast access by index; a hash map gives fast lookup by key. Many brute-force O(n²) solutions become O(n) once you remember what you've already seen in a hash map.

![A hash function sends each key to a slot; a second key that lands on a taken slot is stored in another one](diagrams/hash-map-lookup.drawio.svg)

Finding a key costs one hash and usually one comparison, whatever the number of keys: that is what turns an inner search loop into O(1) on average.

## Concepts

Read the two data structure pages first, then the two patterns.

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Arrays and strings](arrays-and-strings.md) | 📝 draft | How arrays sit in memory, what each operation costs, and why building strings in a loop is slow |
| [Hash maps and sets](hash-maps-and-sets.md) | 📝 draft | Constant-time lookup by key on average, and what can make it slower |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Frequency counting and bucket sort](frequency-counting-and-bucket-sort.md) | 📝 draft | Count things in a hash map, then group or rank them without a full sort |
| [Prefix sums and products](prefix-sums-and-products.md) | 📝 draft | Precompute running totals so each range or 'everything except me' question is O(1) |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) | Easy | ● | Hash set | Add each value to a set; finding it already there means a duplicate. O(n) time, O(n) space | ⬜ todo |
| 2 | [Valid Anagram](https://leetcode.com/problems/valid-anagram/) | Easy | ● | Frequency counting | Same length and the same count for every letter: a 26-slot counter, or a hash map for any alphabet | ⬜ todo |
| 3 | [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | ● | Hash map | Map each value to its index; before adding x, look up `target - x`, so x can't pair with itself | ⬜ todo |
| 4 | [Group Anagrams](https://leetcode.com/problems/group-anagrams/) | Medium | ● | Frequency counting | Group words in a hash map keyed by their sorted letters, or by their 26 letter counts as a tuple | ⬜ todo |
| 5 | [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) | Medium | ● | Bucket sort | Count, put each value in the bucket of its count, then read buckets from the highest until k values. O(n) | ⬜ todo |
| 6 | [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) | Medium | ● | Prefix and suffix products | Product of everything left of i times everything right of i: one pass from each end, no division | ⬜ todo |
| 7 | [Valid Sudoku](https://leetcode.com/problems/valid-sudoku/) | Medium |  | Hash set | A set per row, per column and per box (`(r // 3, c // 3)`); a digit already in one of its sets breaks the rules | ⬜ todo |
| 8 | [Encode and Decode Strings](https://leetcode.com/problems/encode-and-decode-strings/) ([free version](https://www.lintcode.com/problem/659/)) | Medium | ● | Length-prefix encoding | Write each string as its length, a `#`, then the string; decoding reads the length first, so any character is safe | ⬜ todo |
| 9 | [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) | Medium | ● | Hash set | Put every value in a set; start counting only at values whose predecessor is missing, so each run is walked once. O(n) | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved. A problem with a *free version* link needs LeetCode Premium; the free version is the same problem on LintCode.

## Before this section

- [01 Foundations](../01-foundations/): big-O, recursion, sorting, the language toolkit, and how to solve a problem out loud.

## After this section

- [03 Two Pointers](../03-two-pointers/): two indexes moving through an array to avoid nested loops.
