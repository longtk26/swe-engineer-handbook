---
title: 03 Two Pointers
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 03 Two Pointers

When the input is sorted, or when you compare items from both ends, two indexes that move towards each other can replace a nested loop. The skill is knowing which pointer to move and why moving it never skips the answer.

![Pointers at both ends of a sorted array, 1, 3, 4, 6, 9, 11, looking for the sum 13: each step moves one pointer inward and rules out one item, until 4 + 9 = 13](diagrams/two-pointer-pair-sum.drawio.svg)

When the sum is too small, the left item can't reach the target even with the biggest value left, so it's dropped; when it's too big, the right item is dropped. Each step removes one item, so the search is O(n).

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Two pointers](two-pointers.md) | 📝 draft | Two indexes that move by a rule, turning O(n²) pair searches into O(n) |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) | Easy | ● | Two pointers, opposite ends | Two pointers from both ends, skipping characters that aren't letters or digits, comparing lowercased. O(1) space | ⬜ todo |
| 2 | [Two Sum II Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) | Medium |  | Two pointers, opposite ends | Pointers at both ends: if the sum is too small move the left one up, too big move the right one down; the sorted order makes each move safe | ⬜ todo |
| 3 | [3Sum](https://leetcode.com/problems/3sum/) | Medium | ● | Sort, then two pointers | Sort; fix each first value (skipping repeats) and run the sorted two-sum with two pointers on the rest, skipping repeats. O(n²) | ⬜ todo |
| 4 | [Container With Most Water](https://leetcode.com/problems/container-with-most-water/) | Medium | ● | Two pointers, move the shorter side | Start at both ends and always move the shorter line inward: keeping it can never give a bigger area | ⬜ todo |
| 5 | [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) | Hard |  | Two pointers with running maximums | Water above i is min(highest on the left, highest on the right) minus its height; move the side whose running maximum is smaller, since that side decides | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [02 Arrays & Hashing](../02-arrays-and-hashing/): arrays, strings and hash maps: the structures most problems start from.

## After this section

- [04 Sliding Window](../04-sliding-window/): a window over a contiguous range that grows and shrinks.
