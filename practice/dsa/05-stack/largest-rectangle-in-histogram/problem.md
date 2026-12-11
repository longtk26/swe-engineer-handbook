---
title: Largest Rectangle in Histogram
section: 05-stack
level: Hard
core: false
pattern: Monotonic stack
leetcode: https://leetcode.com/problems/largest-rectangle-in-histogram/
---

# Largest Rectangle in Histogram

## Problem

You get the heights of the bars of a histogram. Every bar is 1 unit wide, and the bars stand side by side with no gaps. Return the area of the largest rectangle that fits entirely inside the histogram. The rectangle's sides are parallel to the bars, it covers one or more neighbouring bars, and its height can't be more than the shortest bar it covers.

## Examples

1. Input: `heights = [3, 1, 4, 4, 2]`
   Output: `8`
   The two bars of height 4 next to each other: height 4, width 2.

2. Input: `heights = [1, 2, 3, 4, 5]`
   Output: `9`
   Height 3 across the last three bars. Height 4 across two bars gives 8, and height 5 alone gives 5.

3. Input: `heights = [5, 6]`
   Output: `10`
   Height 5 across both bars.

## Constraints

- 1 ≤ number of bars ≤ 10⁵
- 0 ≤ each height ≤ 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
