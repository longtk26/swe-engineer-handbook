---
title: Add Two Numbers
section: 07-linked-list
level: Medium
core: false
pattern: Walk both lists with a carry
leetcode: https://leetcode.com/problems/add-two-numbers/
---

# Add Two Numbers

## Problem

Two linked lists each hold a non-negative whole number, one digit per node, with the **ones digit first**: `[6, 1, 7]` means 716. Neither number has extra leading zeros, except the number 0 itself, written `[0]`. Return their sum as a new list in the same format.

## Examples

1. Input: `l1 = [6, 1, 7]`, `l2 = [9, 2]`
   Output: `[5, 4, 7]`
   716 + 29 = 745.

2. Input: `l1 = [9, 9]`, `l2 = [1]`
   Output: `[0, 0, 1]`
   99 + 1 = 100: the carry adds a node at the end.

3. Input: `l1 = [0]`, `l2 = [0]`
   Output: `[0]`

## Constraints

- 1 ≤ nodes in each list ≤ 100
- 0 ≤ each value ≤ 9
- No leading zeros, except for the number 0

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
