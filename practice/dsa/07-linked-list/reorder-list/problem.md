---
title: Reorder List
section: 07-linked-list
level: Medium
core: true
pattern: Fast and slow pointers, reversal, merge
leetcode: https://leetcode.com/problems/reorder-list/
---

# Reorder List

## Problem

You get the first node of a linked list. Rearrange its nodes so they alternate between the front and the back: first node, last node, second node, second-to-last node, and so on until they meet in the middle. Move the nodes themselves; don't change any value. Change the list in place and return nothing.

## Examples

1. Input: `head = [10, 20, 30, 40, 50, 60]`
   Output: `[10, 60, 20, 50, 30, 40]`

2. Input: `head = [5, 6, 7, 8, 9]`
   Output: `[5, 9, 6, 8, 7]`
   With an odd count, the middle node ends up last.

The tests read the list from `head` after your function returns.

## Constraints

- 1 ≤ number of nodes ≤ 5 × 10⁴
- 0 ≤ each value ≤ 5 × 10⁴

## Follow-up

Copying the nodes into an array makes it easy, at O(n) extra space. Can you do it with O(1) extra space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
