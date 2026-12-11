---
title: Merge Triplets to Form Target Triplet
section: 16-greedy
level: Medium
core: false
pattern: Greedy filtering
leetcode: https://leetcode.com/problems/merge-triplets-to-form-target-triplet/
---

# Merge Triplets to Form Target Triplet

## Problem

You have a list of `triplets`, each a list of three integers, and a `target` triplet. A **merge** takes two triplets and replaces one of them with their position-by-position maximum: merging `[2, 7, 1]` into `[5, 3, 4]` gives `[5, 7, 4]`. You may merge any number of times, in any order. Return `true` if some triplet in the list can become exactly `target`.

## Examples

1. Input: `triplets = [[1, 4, 2], [3, 1, 5], [2, 2, 7]], target = [3, 4, 5]`
   Output: `true`
   Merge the first two: `[3, 4, 5]`. The third must stay out, since its 7 is too big.

2. Input: `triplets = [[5, 1, 1], [1, 2, 6]], target = [4, 2, 6]`
   Output: `false`
   Any merge with `[5, 1, 1]` puts a 5 in front, and `[1, 2, 6]` alone never gets a 4.

## Constraints

- 1 ≤ number of triplets ≤ 10⁵
- 1 ≤ each value, in the triplets and in `target`, ≤ 1000

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
