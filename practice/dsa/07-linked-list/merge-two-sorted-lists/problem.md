---
title: Merge Two Sorted Lists
section: 07-linked-list
level: Easy
core: true
pattern: Dummy head, merge
leetcode: https://leetcode.com/problems/merge-two-sorted-lists/
---

# Merge Two Sorted Lists

## Problem

You get the first nodes of two linked lists, each sorted from smallest to largest; either can be empty. Join them into one sorted list by relinking the nodes you were given, not by making new ones, and return its first node.

## Examples

1. Input: `list1 = [1, 4, 6]`, `list2 = [2, 3, 7]`
   Output: `[1, 2, 3, 4, 6, 7]`

2. Input: `list1 = []`, `list2 = [0, 5]`
   Output: `[0, 5]`
   When one list is empty, the answer is the other one.

3. Input: `list1 = [2, 2, 3]`, `list2 = [1, 2, 9]`
   Output: `[1, 2, 2, 2, 3, 9]`

## Constraints

- 0 ≤ nodes in each list ≤ 50
- −100 ≤ each value ≤ 100
- Both lists are sorted in non-decreasing order

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
