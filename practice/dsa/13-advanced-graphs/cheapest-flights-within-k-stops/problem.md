---
title: Cheapest Flights Within K Stops
section: 13-advanced-graphs
level: Medium
core: false
pattern: Bellman-Ford
leetcode: https://leetcode.com/problems/cheapest-flights-within-k-stops/
---

# Cheapest Flights Within K Stops

## Problem

There are `n` cities numbered from `0` to `n - 1`. Each entry `[from, to, price]` of `flights` is a one-way flight. Find the cheapest way to get from city `src` to city `dst` with at most `k` stops, where a stop is a city you land in on the way, so the trip has at most `k + 1` flights. Return its total price, or `-1` if no such trip exists.

## Examples

1. Input: `n = 4, flights = [[0, 1, 100], [1, 2, 100], [2, 3, 100], [0, 3, 500], [0, 2, 350]], src = 0, dst = 3, k = 1`
   Output: `450`
   0 → 1 → 2 → 3 costs 300 but has two stops. With one stop allowed, 0 → 2 → 3 for 450 is the best.

2. The same flights with `k = 2`.
   Output: `300`

3. Input: `n = 4, flights = [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 10]], src = 0, dst = 3, k = 0`
   Output: `10`
   With no stops, only the direct flight counts.

## Constraints

- 1 ≤ `n` ≤ 100
- 0 ≤ length of `flights` ≤ n · (n − 1) / 2
- `from` ≠ `to`, and no two flights have the same `from` and `to`
- 1 ≤ `price` ≤ 10⁴
- 0 ≤ `src`, `dst`, `k` < `n`, and `src` ≠ `dst`

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
