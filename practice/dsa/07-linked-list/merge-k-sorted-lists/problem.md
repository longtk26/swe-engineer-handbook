---
title: Merge K Sorted Lists
section: 07-linked-list
level: Hard
core: true
pattern: Min-heap or divide and conquer
leetcode: https://leetcode.com/problems/merge-k-sorted-lists/
---

# Merge K Sorted Lists

## Problem

You get a list of `k` linked lists, each sorted from smallest to largest. Some may be empty, and the outer list may be empty too. Merge them all into one sorted linked list and return its first node.

## Examples

1. Input: `lists = [[1, 5, 9], [2, 3], [4, 10]]`
   Output: `[1, 2, 3, 4, 5, 9, 10]`

2. Input: `lists = [[], [3], []]`
   Output: `[3]`

3. Input: `lists = []`
   Output: `[]`

## Testing

The tests call `build_and_merge` (`buildAndMerge` in TypeScript), a helper already in your stub. It turns each list of values into a linked list and calls your `merge_k_lists`. Write `merge_k_lists` and leave the helper as it is.

## Constraints

- 0 ≤ `k` ≤ 10⁴
- 0 ≤ length of each list ≤ 500
- −10⁴ ≤ each value ≤ 10⁴
- Each list is sorted; the total number of nodes is at most 10⁴

## Follow-up

Merging the lists one after another into a growing result is O(k · N) for N nodes in total. How do you get O(N log k)?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
