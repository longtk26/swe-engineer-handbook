# Coding: Relay Tower Placement

2026-12-11 · coding mode · agy · TypeScript · 45 min · hints allowed

Problem: an unseen medium problem, written by the interviewer, medium level.

## Relay Tower Placement

Medium · Sort, then binary search on the answer with a greedy check

## Problem

You are planning to install `k` relay towers along a straight highway. You are given an integer array `sites` representing candidate mile markers where a tower can be built. Choose `k` entries from `sites` to place the towers so that the smallest distance between any two chosen towers is as large as possible. The distance between two towers at positions `a` and `b` is `|a - b|`. Return the largest possible value of that minimum distance.

## Examples

1. Input: `sites = [1, 2, 4, 8, 9], k = 3`
   Output: `3`
   Place towers at 1, 4, and 8 (or 1, 4, and 9); the smallest distance between any two chosen towers is 3.

2. Input: `sites = [2, 6, 15], k = 2`
   Output: `13`
   Place the two towers at the farthest sites, 2 and 15.

3. Input: `sites = [0, 3, 4, 7, 10, 12], k = 4`
   Output: `3`
   Place towers at 0, 3, 7, and 10 (gaps 3, 4, 3); no choice of 4 sites keeps every gap at least 4.

## Constraints

- 2 ≤ k ≤ length of sites ≤ 10⁵
- -10⁹ ≤ sites[i] ≤ 10⁹
- All values in sites and k are integers.
