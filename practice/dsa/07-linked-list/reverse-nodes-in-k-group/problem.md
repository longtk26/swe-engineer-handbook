---
title: Reverse Nodes in K Group
section: 07-linked-list
level: Hard
core: false
pattern: In-place reversal in groups
leetcode: https://leetcode.com/problems/reverse-nodes-in-k-group/
---

# Reverse Nodes in K Group

## Problem

You get the first node of a linked list and a number `k`. Cut the list into groups of `k` nodes from the front, reverse the order of the nodes inside each full group, and leave a last group shorter than `k` as it is. Move the nodes; don't just swap values. Return the new first node.

## Examples

1. Input: `head = [10, 20, 30, 40, 50, 60, 70]`, `k = 3`
   Output: `[30, 20, 10, 60, 50, 40, 70]`
   Two full groups are reversed; 70 is alone, so it stays.

2. Input: `head = [8, 6, 4, 2]`, `k = 2`
   Output: `[6, 8, 2, 4]`

3. Input: `head = [5, 9, 1]`, `k = 1`
   Output: `[5, 9, 1]`
   Groups of one don't change anything.

## Constraints

- 1 ≤ `k` ≤ number of nodes ≤ 5000
- 0 ≤ each value ≤ 5000

## Follow-up

Can you do it with O(1) extra space? A recursive version uses O(n / k) stack frames; in Python on 5000 nodes it may need `sys.setrecursionlimit`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
