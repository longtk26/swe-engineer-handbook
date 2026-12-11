---
title: 19 Bit Manipulation
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 19 Bit Manipulation

Bit operations solve some problems in O(1) extra space: XOR cancels pairs, n & (n - 1) drops the lowest set bit, shifts and masks read single bits. Two's complement and fixed-width integers explain the edge cases.

![The bits of 5, 3, 5, 6 and 3 in three columns: the columns hold 3, 3 and 2 ones, so the XOR of all five is 110, which is 6, the value without a partner](diagrams/xor-cancels-pairs.drawio.svg)

Look down each column: XOR keeps a 1 only where the column has an odd number of 1s, so every pair cancels and only the value without a partner is left.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Bit manipulation](bit-manipulation.md) | 📝 draft | The bit tricks that turn some problems into a few operations |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Single Number](https://leetcode.com/problems/single-number/) | Easy |  | XOR cancels pairs | XOR every value together: `x ^ x = 0` and `x ^ 0 = x` in any order, so each pair cancels and only the lonely value is left | ⬜ todo |
| 2 | [Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/) | Easy | ● | n & (n - 1) | `n &= n - 1` removes the lowest 1 bit, so count the turns until n is 0. In TypeScript loop while `n !== 0`, since values at or above 2³¹ turn negative | ⬜ todo |
| 3 | [Counting Bits](https://leetcode.com/problems/counting-bits/) | Easy | ● | DP on bits | `bits[i] = bits[i >> 1] + (i & 1)`: `i` without its last bit is smaller and already counted, so add back that bit; O(n) | ⬜ todo |
| 4 | [Reverse Bits](https://leetcode.com/problems/reverse-bits/) | Easy | ● | Shift and mask | 32 times: shift r left, put n's lowest bit (`n & 1`) into its free last place, then shift n right. Always run all 32 rounds; in TypeScript shift n with `>>>` and return `r >>> 0` | ⬜ todo |
| 5 | [Missing Number](https://leetcode.com/problems/missing-number/) | Easy | ● | XOR or sum | XOR n, every index and every value: each present value cancels its own index and the missing one is left. Or n(n + 1)/2 minus the sum | ⬜ todo |
| 6 | [Sum of Two Integers](https://leetcode.com/problems/sum-of-two-integers/) | Medium | ● | Add with XOR and carry | `a ^ b` is the sum without carries and `(a & b) << 1` the carries; repeat on those two until the carry is 0. In Python mask each step with `0xFFFFFFFF` and convert back to signed | ⬜ todo |
| 7 | [Reverse Integer](https://leetcode.com/problems/reverse-integer/) | Medium |  | Digits with an overflow check | Pop digits from the absolute value and push them onto the result; before `r * 10 + d`, return 0 if r > 214748364, or r equals it and d is too big (over 7, or over 8 for a negative) | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [18 Math & Geometry](../18-math-and-geometry/): matrix tricks and the bits of math interviews use.

## After this section

- This is the last topic. Go back over the core problems of every section, solving each from a blank page.
- Space out the review: solve again the problems you solved longest ago, and the ones you needed hints for.
- Practise under interview conditions: mock coding interviews with a timer, explaining your approach out loud while you code.
