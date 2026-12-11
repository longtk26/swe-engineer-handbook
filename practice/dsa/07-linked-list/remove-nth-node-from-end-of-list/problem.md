---
title: Remove Nth Node From End of List
section: 07-linked-list
level: Medium
core: true
pattern: Two pointers with a gap
leetcode: https://leetcode.com/problems/remove-nth-node-from-end-of-list/
---

# Remove Nth Node From End of List

## Problem

You get the first node of a linked list and a number `n`. Take out the node that is `n`th when you count from the tail (the tail itself is 1st), and return the first node of what's left.

## Examples

1. Input: `head = [10, 20, 30, 40, 50]`, `n = 2`
   Output: `[10, 20, 30, 50]`
   Counting from the tail, 50 is 1st and 40 is 2nd.

2. Input: `head = [4, 8]`, `n = 2`
   Output: `[8]`
   The node to remove can be the head itself.

3. Input: `head = [4]`, `n = 1`
   Output: `[]`

## Constraints

- 1 ≤ number of nodes ≤ 30
- 0 ≤ each value ≤ 100
- 1 ≤ `n` ≤ number of nodes

## Follow-up

Can you do it in a single pass over the list?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
