---
title: Hand of Straights
section: 16-greedy
level: Medium
core: false
pattern: Greedy with counts
leetcode: https://leetcode.com/problems/hand-of-straights/
---

# Hand of Straights

## Problem

You hold cards with the integer values in `hand`, and a group size `group_size`. Can you split **all** the cards into groups of exactly `group_size` cards, where each group is a run of consecutive values (such as 6, 7, 8)? Return `true` or `false`.

## Examples

1. Input: `hand = [10, 12, 11, 4, 5, 6], group_size = 3`
   Output: `true`
   The groups 4, 5, 6 and 10, 11, 12.

2. Input: `hand = [1, 2, 2, 3, 3, 4, 6, 7], group_size = 4`
   Output: `false`
   The 1 must start 1, 2, 3, 4. What's left, 2, 3, 6, 7, is not a run.

## Constraints

- 1 ≤ length of `hand` ≤ 10⁴
- 0 ≤ each value ≤ 10⁹
- 1 ≤ `group_size` ≤ length of `hand`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
