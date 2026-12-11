---
title: Reverse Linked List
section: 07-linked-list
level: Easy
core: true
pattern: In-place reversal
leetcode: https://leetcode.com/problems/reverse-linked-list/
---

# Reverse Linked List

## Problem

You get the first node of a singly linked list, or nothing for an empty list. Turn the list around so the last node comes first, and return the new first node.

## Examples

1. Input: `head = [3, 7, 1, 9]`
   Output: `[9, 1, 7, 3]`

2. Input: `head = []`
   Output: `[]`
   An empty list stays empty.

The tests write a list as the values from head to tail.

## Constraints

- 0 ≤ number of nodes ≤ 5000
- −5000 ≤ each value ≤ 5000

## Follow-up

Can you write it both with a loop and with recursion? In Python, a recursive version on 5000 nodes needs a higher limit: `sys.setrecursionlimit(10_000)`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
