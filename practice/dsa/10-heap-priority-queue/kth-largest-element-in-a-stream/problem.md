---
title: Kth Largest Element in a Stream
section: 10-heap-priority-queue
level: Easy
core: true
pattern: Min-heap of size k
leetcode: https://leetcode.com/problems/kth-largest-element-in-a-stream/
---

# Kth Largest Element in a Stream

## Problem

Scores arrive one at a time, and after each one you must report the k-th highest score seen so far. Repeats count: in 9, 7, 7 the 2nd highest score is 7. Write a class `KthLargest`:

- `KthLargest(k, nums)` starts with the number `k` and the scores already in `nums`.
- `add(val)` adds the score `val` and returns the k-th largest of all the scores so far.

Whenever `add` is called, there are at least `k` scores, counting the new one.

## Examples

1. Calls: `KthLargest(2, [7, 1, 5])`, `add(3)`, `add(9)`, `add(6)`, `add(8)`
   Results: `null`, `5`, `7`, `7`, `8`
   After `add(3)` the scores are 7, 5, 3, 1 from high to low, so the 2nd is 5. After `add(9)` it's 7. A 6 doesn't change the top two (9, 7); an 8 pushes 7 out of second place.

2. Calls: `KthLargest(4, [2, 2, 2])`, `add(2)`, `add(1)`, `add(3)`, `add(3)`, `add(5)`, `add(4)`
   Results: `null`, `2`, `2`, `2`, `2`, `2`, `3`
   Before the first `add` there are only 3 scores; the 4th largest exists from then on. At the end the top four are 5, 4, 3, 3.

## Constraints

- 0 ≤ length of `nums` ≤ 10⁴
- 1 ≤ `k` ≤ length of `nums` + 1
- −10⁴ ≤ each score ≤ 10⁴
- At most 10⁴ calls to `add`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
