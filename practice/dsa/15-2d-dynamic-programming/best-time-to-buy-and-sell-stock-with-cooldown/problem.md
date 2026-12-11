---
title: Best Time to Buy and Sell Stock with Cooldown
section: 15-2d-dynamic-programming
level: Medium
core: false
pattern: State-machine DP
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/
---

# Best Time to Buy and Sell Stock with Cooldown

## Problem

`prices[i]` is the price of one share on day `i`. You may trade as often as you like, under three rules:

- You hold at most one share at a time, so you must sell before you buy again.
- On any day you can buy, sell, or do nothing, but not more than one of these.
- The day after a sale is a rest day: you cannot buy on it.

Return the largest total profit you can make. Doing nothing at all gives `0`.

## Examples

1. Input: `prices = [2, 5, 1, 3, 8]`
   Output: `8`
   Buy on day 0 at 2 and sell on day 1 at 5. Day 2 is a rest day. Buy on day 3 at 3 and sell on day 4 at 8: 3 + 5 = 8. Buying at 1 on day 2 would give more, but that is the rest day.

2. Input: `prices = [9, 7, 4, 1]`
   Output: `0`
   The price only falls, so the best plan is never to buy.

3. Input: `prices = [1, 4, 2, 6]`
   Output: `5`
   Buy at 1 and sell at 6. Selling at 4 first would make day 2 a rest day, and buying again at 6 earns nothing.

## Constraints

- 1 ≤ length of `prices` ≤ 5000
- 0 ≤ each price ≤ 1000
- A top-down solution recurses once per day, up to 5000 calls deep, and with `@cache` each level can take two stack frames. In Python, raise the limit first: `sys.setrecursionlimit(20_000)`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
