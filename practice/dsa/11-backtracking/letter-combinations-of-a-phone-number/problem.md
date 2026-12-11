---
title: Letter Combinations of a Phone Number
section: 11-backtracking
level: Medium
core: false
pattern: Combinations
leetcode: https://leetcode.com/problems/letter-combinations-of-a-phone-number/
---

# Letter Combinations of a Phone Number

## Problem

On an old phone keypad, the digits 2 to 9 each stand for a few letters:

| Digit | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|
| Letters | abc | def | ghi | jkl | mno | pqrs | tuv | wxyz |

You get a string `digits` made of those digits. Return every string you could type by choosing one letter for each digit, in the digits' order. The strings can be in any order. An empty `digits` gives an empty list.

## Examples

1. Input: `digits = "47"`
   Output: `["gp", "gq", "gr", "gs", "hp", "hq", "hr", "hs", "ip", "iq", "ir", "is"]`
   3 letters for 4 times 4 letters for 7: 12 strings.

2. Input: `digits = "9"`
   Output: `["w", "x", "y", "z"]`

3. Input: `digits = ""`
   Output: `[]`

## Constraints

- 0 ≤ length of `digits` ≤ 4
- Each character of `digits` is between `'2'` and `'9'`.

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
