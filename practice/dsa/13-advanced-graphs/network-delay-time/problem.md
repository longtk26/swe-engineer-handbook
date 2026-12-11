---
title: Network Delay Time
section: 13-advanced-graphs
level: Medium
core: false
pattern: Dijkstra
leetcode: https://leetcode.com/problems/network-delay-time/
---

# Network Delay Time

## Problem

A network has `n` servers numbered from `1` to `n`. Each entry `[u, v, w]` of `times` is a one-way link: a signal leaving server `u` arrives at server `v` after `w` milliseconds. Server `k` sends a signal at time 0, and every server passes it on along all its links as soon as it arrives. Return the time at which the last server receives the signal, or `-1` if some server never receives it.

## Examples

1. Input: `times = [[1, 2, 4], [1, 3, 1], [3, 2, 2], [2, 4, 1]], n = 4, k = 1`
   Output: `4`
   Server 3 gets the signal at 1. Server 2 gets it at 3 through server 3, sooner than the direct link's 4. Server 4 gets it at 4.

2. Input: `times = [[1, 2, 3], [3, 2, 1]], n = 3, k = 1`
   Output: `-1`
   No link leads into server 3 from servers that have the signal.

## Constraints

- 1 ≤ `k` ≤ `n` ≤ 100
- 1 ≤ length of `times` ≤ 6000
- `u` ≠ `v`, and no two links have the same `u` and `v`
- 0 ≤ `w` ≤ 100

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
