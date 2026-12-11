---
title: 05 Stack
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 05 Stack

A stack remembers what is still open: brackets waiting for a match, operands waiting for an operator, or items still waiting for a bigger one. The monotonic stack finds the next greater or smaller element for every item in one pass.

![Next greater element of 4, 2, 1, 3, 6 with a stack: 4, 2 and 1 wait on the stack; 3 pops 1 and 2, 6 pops 3 and 4, and 6 is left with no answer](diagrams/monotonic-stack-next-greater.drawio.svg)

The stack holds the items still waiting for a bigger one, in decreasing order; each item is popped the moment its answer arrives, so every item is pushed and popped once and the whole pass is O(n).

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Stacks](stacks.md) | 📝 draft | Last in, first out: how a stack tracks what is still waiting to be closed |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Monotonic stack](monotonic-stack.md) | 📝 draft | A stack kept in order, which answers 'next greater or smaller' for every item in O(n) |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) | Easy | ● | Stack | Push each opener; a closer must match the opener on top, which is popped. Valid only if nothing fails and the stack ends empty | ⬜ todo |
| 2 | [Min Stack](https://leetcode.com/problems/min-stack/) | Medium | ● | Stack with running minimums | Push each value together with the minimum so far, `(val, min(val, current min))`; the top pair always holds the minimum, even after pops | ⬜ todo |
| 3 | [Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) | Medium |  | Stack | Push numbers; an operator pops the right operand first, then the left, and pushes the result. Divide towards zero: `int(a / b)`, `Math.trunc` | ⬜ todo |
| 4 | [Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) | Medium |  | Backtracking | Build strings recursively: add `(` while fewer than n are open, add `)` only while it closes an open one, so every full string is valid | ⬜ todo |
| 5 | [Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) | Medium |  | Monotonic stack | Stack of indexes of days still waiting, temperatures decreasing; a warmer day pops each cooler one, whose answer is the index gap. O(n) | ⬜ todo |
| 6 | [Car Fleet](https://leetcode.com/problems/car-fleet/) | Medium |  | Sort, then monotonic stack | Sort by position from the front and compute each car's arrival time alone; a car arriving no later than the fleet ahead joins it, a later one starts a new fleet | ⬜ todo |
| 7 | [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) | Hard |  | Monotonic stack | Increasing stack of indexes; when a shorter bar pops bar j, j's rectangle spans from just after the new top to just before the shorter bar. Add a 0 at the end | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [04 Sliding Window](../04-sliding-window/): a window over a contiguous range that grows and shrinks.

## After this section

- [06 Binary Search](../06-binary-search/): halving the search space on sorted data and on answers.
