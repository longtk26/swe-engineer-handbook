---
title: 18 Math & Geometry
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 18 Math & Geometry

These problems test careful index work and a few known tricks rather than a data structure: rotating or walking a matrix in place, multiplying numbers stored as strings, raising to a power in O(log n).

![A 3 by 3 grid of letters a to i, transposed so the top row a b c becomes the left column, then each row reversed so a b c ends up as the right column: a quarter turn clockwise](diagrams/rotate-transpose-reverse.drawio.svg)

A hard move becomes two easy ones: the transpose turns rows into columns, and reversing each row mirrors them, which together turn the matrix a quarter clockwise in place, with no second matrix.

## Concepts

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Matrix techniques](matrix-techniques.md) | 📝 draft | Rotate, walk and mark a matrix without extra space |
| [Math for coding interviews](math-for-coding-interviews.md) | 📝 draft | The small math tricks that keep coming back |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Rotate Image](https://leetcode.com/problems/rotate-image/) | Medium | ● | Transpose, then reverse rows | (r, c) goes to (c, n − 1 − r): swap matrix[r][c] with matrix[c][r] for c > r only (the transpose), then reverse each row. O(n²) time, O(1) space | ⬜ todo |
| 2 | [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/) | Medium | ● | Shrinking boundaries | Keep top, bottom, left, right; walk the top row, right column, bottom row, left column, moving each bound in after its side; check top ≤ bottom and left ≤ right again before the bottom and left legs | ⬜ todo |
| 3 | [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/) | Medium | ● | In-place markers | Save whether row 0 and column 0 hold a 0 in two flags; mark each other 0 in matrix[r][0] and matrix[0][c]; clear the inner cells from those marks, then row 0 and column 0 last from the flags. O(1) space | ⬜ todo |
| 4 | [Happy Number](https://leetcode.com/problems/happy-number/) | Easy |  | Cycle detection | Replacing n by its digit-square sum must end in a loop (values soon stay ≤ 243); detect it with a set of seen values or Floyd's slow and fast steps, and n is happy if the loop is at 1 | ⬜ todo |
| 5 | [Plus One](https://leetcode.com/problems/plus-one/) | Easy |  | Digits with a carry | From the last digit: a 9 becomes 0 and the carry moves left, anything else goes up by one and you're done; if every digit was 9, put a 1 in front | ⬜ todo |
| 6 | [Pow(x, n)](https://leetcode.com/problems/powx-n/) | Medium |  | Fast exponentiation | For n < 0 use 1/x and −n; then square the base while halving n, multiplying it into the result when n is odd: O(log n). In TypeScript halve with Math.floor(n / 2), never n >> 1 | ⬜ todo |
| 7 | [Multiply Strings](https://leetcode.com/problems/multiply-strings/) | Medium |  | Long multiplication | num1[i] × num2[j] adds to slot i + j + 1 of an array of m + n digits, with the carry to slot i + j; strip leading zeros, keeping "0" for a zero product. O(m · n) | ⬜ todo |
| 8 | [Detect Squares](https://leetcode.com/problems/detect-squares/) | Medium |  | Hash map of points | Count each point in a hash map; for a query (x, y), try each stored point (px, py) with abs(px − x) = abs(py − y) ≠ 0 as the diagonal and add count(px, py) · count(x, py) · count(px, y) | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [17 Intervals](../17-intervals/): ranges with a start and an end: merging, overlaps and rooms.

## After this section

- [19 Bit Manipulation](../19-bit-manipulation/): working with numbers one bit at a time.
