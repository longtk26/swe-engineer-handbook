---
title: Pow(x, n)
section: 18-math-and-geometry
level: Medium
core: false
pattern: Fast exponentiation
leetcode: https://leetcode.com/problems/powx-n/
---

# Pow(x, n)

## Problem

Compute `x` raised to the power `n`, where `x` is a floating-point number and `n` is a whole number that may be negative or zero. Write the computation yourself rather than calling a built-in power function or operator. Answers within 10⁻⁵ of the exact value are accepted.

## Examples

1. Input: `x = 3.0, n = 5`
   Output: `243.0`

2. Input: `x = 3.0, n = -2`
   Output: `0.11111`
   A negative power is one over the positive power: 1 / 3² = 1 / 9.

3. Input: `x = 5.0, n = 0`
   Output: `1.0`. Any non-zero number to the power 0 is 1.

4. Input: `x = 1.0, n = -2147483648`
   Output: `1.0`
   `n` is the smallest 32-bit integer, so multiplying `n` times is far too slow, and `-n` doesn't fit in 32 bits.

## Constraints

- −100.0 < `x` < 100.0
- −2³¹ ≤ `n` ≤ 2³¹ − 1
- `x` is not 0 when `n` ≤ 0
- The answer is between −10⁴ and 10⁴

## Notes

<!-- Yours: the mistake you made, the idea that unlocked it. -->
