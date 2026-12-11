---
title: Best Time to Buy and Sell Stock
section: 04-sliding-window
level: Easy
core: true
pattern: Running minimum
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock/
---

# Best Time to Buy and Sell Stock

## Problem

You get a list of a stock's price on each day, in order. You may buy one share on one day and sell it on a **later** day. Return the largest profit you can make. If every possible sale loses money or breaks even, don't trade and return 0.

## Examples

1. Input: `prices = [4, 9, 2, 6, 1, 5]`
   Output: `5`
   Buy at 4 on day 0 and sell at 9 on day 1. Buying at the lowest price, 1, only gives 4.

2. Input: `prices = [8, 6, 5, 3]`
   Output: `0`
   The price only falls, so every sale would lose money.

## Constraints

- 1 ≤ length of `prices` ≤ 10⁵
- 0 ≤ each price ≤ 10⁴

## Follow-up

Checking every buy day against every later sell day is O(n²). Can you do it in one pass with O(1) extra space?

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
