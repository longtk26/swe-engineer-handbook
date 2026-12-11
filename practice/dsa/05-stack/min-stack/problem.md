---
title: Min Stack
section: 05-stack
level: Medium
core: true
pattern: Stack with running minimums
leetcode: https://leetcode.com/problems/min-stack/
---

# Min Stack

## Problem

Write a class `MinStack`, a stack of integers that can also tell you its smallest value at any moment. It has these methods, and **each one must run in O(1) time**:

- `MinStack()` makes an empty stack.
- `push(val)` puts `val` on top.
- `pop()` removes the top value. It returns nothing.
- `top()` returns the top value without removing it.
- `get_min()` returns the smallest value currently in the stack (`getMin()` in TypeScript).

`pop`, `top` and `get_min` are only called when the stack isn't empty.

## Examples

1. Calls: `MinStack()`, `push(5)`, `push(8)`, `push(2)`, `get_min()`, `pop()`, `top()`, `get_min()`
   Results: `null`, `null`, `null`, `null`, `2`, `null`, `8`, `5`
   After 2 is popped, the smallest value left is 5 again.

2. Calls: `MinStack()`, `push(3)`, `push(3)`, `push(4)`, `get_min()`, `pop()`, `get_min()`, `pop()`, `get_min()`
   Results: `null`, `null`, `null`, `null`, `3`, `null`, `3`, `null`, `3`
   Popping one copy of the minimum leaves the other one.

## Constraints

- −2³¹ ≤ `val` ≤ 2³¹ − 1
- At most 3 × 10⁴ calls in total

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
