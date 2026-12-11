---
title: Linked List Cycle
section: 07-linked-list
level: Easy
core: true
pattern: Fast and slow pointers
leetcode: https://leetcode.com/problems/linked-list-cycle/
---

# Linked List Cycle

## Problem

You get the first node of a linked list. Normally, following `next` from node to node ends at nothing. In a broken list, some node's `next` points back to an earlier node (or to itself), so the walk never ends. Return `true` if the list loops like this, `false` if it ends.

## Examples

The tests write a list as its `values`, plus `pos`: the index of the node the last node points back to, or −1 when the last node points to nothing. Your function never sees `pos`, only the nodes.

1. Input: `values = [5, 1, 8, 3]`, `pos = 1`
   Output: `true`
   After 3 comes 1 again, then 8, 3, 1… forever.

2. Input: `values = [2, 9]`, `pos = -1`
   Output: `false`

3. Input: `values = [7]`, `pos = 0`
   Output: `true`
   A single node can point to itself.

## Testing

The tests call `build_and_check(values, pos)` (`buildAndCheck` in TypeScript), a helper already in your stub. It builds the list with its loop and calls your `has_cycle` with the first node. Write `has_cycle` and leave the helper as it is.

## Constraints

- 0 ≤ number of nodes ≤ 10⁴
- −10⁵ ≤ each value ≤ 10⁵
- `pos` is −1 or a valid index

## Follow-up

A set of visited nodes works in O(n) space. Can you do it with O(1) extra space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
