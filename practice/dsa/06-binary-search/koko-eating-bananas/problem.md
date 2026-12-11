---
title: Koko Eating Bananas
section: 06-binary-search
level: Medium
core: false
pattern: Binary search on the answer
leetcode: https://leetcode.com/problems/koko-eating-bananas/
---

# Koko Eating Bananas

## Problem

Koko has piles of bananas, `piles[i]` in pile `i`, and `h` hours before the guards return. She picks one eating speed `k` (bananas per hour) and keeps it. Each hour she takes one pile and eats up to `k` bananas from it; if the pile has fewer than `k` left, she finishes it and waits for the next hour. Return the smallest whole-number speed `k` that lets her eat every banana within `h` hours.

## Examples

1. Input: `piles = [5, 9, 2], h = 6`
   Output: `3`
   At speed 3 the piles take 2, 3 and 1 hours: 6 in total. At speed 2 they take 3, 5 and 1: 9 hours, too many.

2. Input: `piles = [12, 7, 30, 4], h = 4`
   Output: `30`
   With one hour per pile, the biggest pile must be finished in a single hour.

## Constraints

- 1 ≤ length of `piles` ≤ 10⁴
- length of `piles` ≤ `h` ≤ 10⁹
- 1 ≤ each pile ≤ 10⁹

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
