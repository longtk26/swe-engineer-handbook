---
title: 04 Sliding Window
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 04 Sliding Window

Problems about the best contiguous subarray or substring can often be solved in one pass: grow a window on the right, shrink it on the left when it breaks a rule, and keep the best one seen. A monotonic deque extends the idea to window maximums.

![A window over 2, 3, 1, 6, 1, 1, 2, 1 looking for the longest stretch with a sum of at most 7: the right end moves one step each row, the left end jumps forward when the sum goes over 7, and the longest window is 1, 1, 2, 1](diagrams/variable-window-sum.drawio.svg)

The right end moves one step every row and the left end only ever moves forward, so each item enters the window once and leaves it once: O(n) for the whole scan, instead of checking all O(n²) ranges.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Sliding window](sliding-window.md) | 📝 draft | Grow on the right, shrink on the left, and track the best window in one pass |
| [Monotonic deque](monotonic-deque.md) | 📝 draft | A double-ended queue that keeps candidates in order, so each window's maximum is O(1) |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) | Easy | ● | Running minimum | Walk the prices once, keeping the lowest price so far; selling today earns the price minus that minimum, so keep the largest. O(n), O(1) space | ⬜ todo |
| 2 | [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) | Medium | ● | Variable-size window | Grow the window on the right; when the new character is already inside, move the left end past its last copy (never backwards). Track the longest window | ⬜ todo |
| 3 | [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) | Medium | ● | Variable-size window with counts | A window can become one letter when its length minus the count of its most common letter is at most k; shrink from the left while it isn't | ⬜ todo |
| 4 | [Permutation in String](https://leetcode.com/problems/permutation-in-string/) | Medium |  | Fixed-size window with counts | Slide a window of len(s1) over s2, updating 26 letter counts as one letter enters and one leaves; answer true when they equal s1's counts | ⬜ todo |
| 5 | [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) | Hard | ● | Variable-size window, shrink while valid | Count what t needs and how many characters are still missing; grow until nothing is missing, then shrink from the left while it stays valid, recording the shortest | ⬜ todo |
| 6 | [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) | Hard |  | Monotonic deque | Keep a deque of indexes with falling values: pop smaller values off the back before pushing, pop the front when it leaves the window; the front is each window's maximum | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [03 Two Pointers](../03-two-pointers/): two indexes moving through an array to avoid nested loops.

## After this section

- [05 Stack](../05-stack/): last in, first out: matching pairs and the next greater element.
