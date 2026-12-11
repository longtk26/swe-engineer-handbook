---
title: Car Fleet
section: 05-stack
level: Medium
core: false
pattern: Sort, then monotonic stack
leetcode: https://leetcode.com/problems/car-fleet/
---

# Car Fleet

## Problem

Cars drive along a one-lane road towards a destination at mile `target`. Car `i` starts at mile `position[i]` and drives at a constant `speed[i]` miles per hour. A car can't overtake: when it catches up with a slower car ahead, it slows down and they drive on together, bumper to bumper. A group of cars driving together like this is a **fleet**; a single car on its own is a fleet too. Cars that meet exactly at the destination count as one fleet.

Return how many fleets reach the destination.

## Examples

1. Input: `target = 20, position = [0, 4, 10, 16], speed = [4, 4, 2, 1]`
   Output: `2`
   On their own, the cars would arrive after 5, 4, 5 and 4 hours. The car at 16 is in front and arrives at hour 4; the car at 10 can't catch it (it needs 5 hours), so it leads a second fleet. The cars at 4 and 0 would arrive at hours 4 and 5, no later than that second fleet, so they catch it and join it.

2. Input: `target = 10, position = [6, 2], speed = [2, 1]`
   Output: `2`
   The front car arrives at hour 2, the back car at hour 8: they never meet.

3. Input: `target = 12, position = [0, 6], speed = [2, 1]`
   Output: `1`
   Both would arrive at hour 6, so they meet at the destination.

## Constraints

- 1 ≤ number of cars ≤ 10⁵
- 0 < `target` ≤ 10⁶
- 0 ≤ `position[i]` < `target`, and all positions are different
- 0 < `speed[i]` ≤ 10⁶

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
