---
title: Find Median From Data Stream
section: 10-heap-priority-queue
level: Hard
core: true
pattern: Two heaps
leetcode: https://leetcode.com/problems/find-median-from-data-stream/
---

# Find Median From Data Stream

## Problem

Numbers arrive one at a time, and at any moment you may be asked for the median of all the numbers so far: the middle value when there is an odd count, or the average of the two middle values when the count is even. Write a class `MedianFinder`:

- `MedianFinder()` starts with no numbers.
- `add_num(num)` adds the integer `num` (`addNum` in TypeScript).
- `find_median()` returns the median of every number added so far, as a float (`findMedian` in TypeScript). It is only called after at least one `add_num`.

Answers within 10⁻⁵ of the true median are accepted.

## Examples

1. Calls: `MedianFinder()`, `add_num(4)`, `find_median()`, `add_num(9)`, `find_median()`, `add_num(1)`, `find_median()`, `add_num(6)`, `find_median()`
   Results: `null`, `null`, `4.0`, `null`, `6.5`, `null`, `4.0`, `null`, `5.0`
   With 1, 4, 9 the middle value is 4. With 1, 4, 6, 9 it's the average of 4 and 6.

2. Calls: `MedianFinder()`, `add_num(-5)`, `find_median()`, `add_num(3)`, `add_num(3)`, `find_median()`, `add_num(-8)`, `find_median()`, `add_num(3)`, `find_median()`
   Results: `null`, `null`, `-5.0`, `null`, `null`, `3.0`, `null`, `-1.0`, `null`, `3.0`
   Sorted, the last two states are −8, −5, 3, 3 (average of −5 and 3) and −8, −5, 3, 3, 3.

## Constraints

- −10⁵ ≤ `num` ≤ 10⁵
- At most 5 × 10⁴ calls in total

## Follow-up

If every number were a whole number from 0 to 100, what could you use instead of heaps? And if almost all of them were, with a few outside that range?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
