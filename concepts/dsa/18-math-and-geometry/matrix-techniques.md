---
title: Matrix techniques
track: dsa
section: 18-math-and-geometry
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Matrix techniques

> **TL;DR:** Matrix problems are about where each cell goes, not about a data structure. Write the move as an **index map**: a quarter turn clockwise sends cell `(r, c)` to `(c, n − 1 − r)`. To do it **in place**, split the move into two easy ones: **transpose** (swap across the diagonal), then **reverse each row**. To walk a matrix **in a spiral**, keep four bounds (`top`, `bottom`, `left`, `right`), walk one side, and pull that bound in by one, until the bounds cross. To change cells based on what the matrix held **before** you started, without a copy, store notes **inside the matrix**: its first row and first column can record which rows and columns to clear, with two flags for their own contents. All three run in O(m · n) time and O(1) extra space.

## Why it matters

Rotating an image, printing a board in a spiral, or clearing rows and columns are easy with a second matrix and a few loops. The interview question is almost always the same follow-up: **do it in place**, with O(1) extra space. That turns a typing exercise into a question about order: which cells can you overwrite, and when, without losing a value you still need? The three tricks here answer that question for the problems that come up most.

## How it works

### Indexes and index maps

A matrix with `m` rows and `n` columns has cells `(r, c)` with `0 ≤ r < m` and `0 ≤ c < n`. `matrix[r]` is a row; a column has no object of its own, you read it as `matrix[r][c]` for every `r`.

Every reflection or rotation of a square `n × n` matrix is a rule for where `(r, c)` goes. Writing the rule down first prevents most off-by-one mistakes:

| Move | `(r, c)` goes to | In place, as |
|---|---|---|
| Transpose (swap across the main diagonal) | `(c, r)` | swap each pair above the diagonal with its mirror below |
| Mirror left to right | `(r, n − 1 − c)` | reverse each row |
| Flip upside down | `(n − 1 − r, c)` | reverse the order of the rows |
| Quarter turn clockwise | `(c, n − 1 − r)` | transpose, then reverse each row |
| Quarter turn anticlockwise | `(n − 1 − c, r)` | transpose, then flip upside down |
| Half turn | `(n − 1 − r, n − 1 − c)` | reverse each row, then flip upside down |

Each line can be checked on one corner: a quarter turn clockwise must send the top-left corner `(0, 0)` to the top-right corner `(0, n − 1)`, and `(c, n − 1 − r)` gives exactly that.

### Rotating in place: transpose, then reverse

The rotation rule `(r, c) → (c, n − 1 − r)` is two simpler moves in a row. The transpose takes `(r, c)` to `(c, r)`, and mirroring left to right takes that to `(c, n − 1 − r)`. Both are easy in place: a transpose is a set of swaps, and reversing a row is two pointers moving towards each other.

![A 3 by 3 grid of letters a to i, transposed so the top row a b c becomes the left column, then each row reversed so a b c ends up as the right column: a quarter turn clockwise](diagrams/rotate-transpose-reverse.drawio.svg)

Follow the purple top row: the transpose turns it into the left column, and reversing each row moves it to the right column, which is where a quarter turn clockwise puts the top row.

Two details matter in the transpose. Swap only the pairs **above** the diagonal (`c > r`): visiting every pair swaps each one twice and leaves the matrix as it was. And the cells on the diagonal (`a`, `e`, `i` above) never move.

The other way to rotate in place moves four cells at a time: for each ring from the outside in, the cell from the left side goes to the top, the bottom to the left, the right to the bottom, and the saved top to the right. It does the same work with one temporary value, but the four index expressions are easy to mix up, so transpose and reverse is the safer one to write under pressure.

Both only work on a **square** matrix. Turning an `m × n` matrix gives an `n × m` one, which can't fit in the same rows, so it needs a new matrix.

### The spiral walk: shrinking bounds

Keep four numbers: the first and last row not yet walked (`top`, `bottom`) and the first and last column (`left`, `right`). Then repeat four legs while `top ≤ bottom` and `left ≤ right`:

1. Walk the top row from `left` to `right`, then `top += 1`.
2. Walk the right column from `top` to `bottom`, then `right −= 1`.
3. If `top ≤ bottom`, walk the bottom row from `right` back to `left`, then `bottom −= 1`.
4. If `left ≤ right`, walk the left column from `bottom` back up to `top`, then `left += 1`.

![A 4 by 5 grid numbered 1 to 20 in spiral order, with arrows for the four legs of the outer ring: top row right, right column down, bottom row left, left column up, and the inner ring shaded purple](diagrams/spiral-shrinking-bounds.drawio.svg)

Each leg uses up one row or column and moves the bound past it, so no cell is visited twice; the inner ring (15 to 20) is the same loop on a smaller rectangle.

The two checks in legs 3 and 4 are the part people forget. When the rectangle left over is a single row, leg 1 walks it and `top` moves past `bottom`; without the check, leg 3 would walk the same row again backwards. A single column has the same problem with legs 2 and 4.

Another way: walk with a direction `(dr, dc)` and turn right whenever the next cell is off the grid or already visited. It needs a visited mark for each cell (an extra m × n array, or a value written into the matrix), so the bounds version is the usual answer. Both visit every cell once: O(m · n) time.

### Notes inside the matrix: in-place markers

Some changes depend on what the matrix held **at the start**, but making them changes the matrix. Clearing the row and column of every 0 is the standard example: if you clear as you scan, the zeros you write look like original zeros and wipe out everything. The fixes trade space for care:

| Approach | Extra space | Idea |
|---|---|---|
| Copy the matrix | O(m · n) | read the copy, write the original |
| Two sets | O(m + n) | first pass: record the rows and columns that hold a 0; second pass: clear them |
| First row and column as notes | O(1) | the same two sets, stored in the matrix's own first row and first column |

The O(1) version, in order:

1. Look at the first row and the first column, and save in two booleans whether each one holds a 0 of its own. This has to happen first, because the next step writes over them.
2. Scan the rest of the matrix. For each 0 at `(r, c)`, write a note: `matrix[r][0] = 0` and `matrix[0][c] = 0`.
3. Scan the rest again. Clear `(r, c)` if its row's note `matrix[r][0]` or its column's note `matrix[0][c]` is 0.
4. Last, clear the whole first row if its flag is set, then the whole first column if its flag is set. Doing this earlier would erase notes that step 3 still reads.

![Three 4 by 4 grids: the start with two zeros; after pass 1, notes written as zeros into the first row and column in yellow; after pass 2, every noted row and column cleared and four cells kept](diagrams/set-zeroes-markers.drawio.svg)

The notes cost nothing: the cells that hold them would be cleared anyway, since they sit in a row or column that has a 0.

The same idea works whenever a cell needs one more bit of information: write a value that can't occur in the input (a `"#"` on a board of letters, a negative number in a matrix of counts), or pack the old and new state into one number, and decode it in a final pass.

## In practice

**A quarter turn anticlockwise, in place.** The same two-step idea as the clockwise turn, with the second step flipping the order of the rows instead of reversing each row (the table above).

```python
def rotate_anticlockwise(matrix: list[list[int]]) -> None:
    n = len(matrix)
    for r in range(n):
        for c in range(r + 1, n):          # above the diagonal only: each pair swapped once
            matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]
    matrix.reverse()                       # flip upside down: (r, c) -> (n - 1 - r, c)

grid = [[1, 2, 3],
        [4, 5, 6],
        [7, 8, 9]]
rotate_anticlockwise(grid)
print(grid)  # [[3, 6, 9], [2, 5, 8], [1, 4, 7]]
```

```typescript
function rotateAnticlockwise(matrix: number[][]): void {
  const n = matrix.length;
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {      // above the diagonal only: each pair swapped once
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
    }
  }
  matrix.reverse();                        // flip upside down: (r, c) -> (n - 1 - r, c)
}

const grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
rotateAnticlockwise(grid);
console.log(grid); // [ [ 3, 6, 9 ], [ 2, 5, 8 ], [ 1, 4, 7 ] ]
```

The right column `3, 6, 9` became the top row, as an anticlockwise turn should. Both loops touch each cell a constant number of times: O(n²) time, O(1) extra space.

**Filling a matrix in spiral order.** The bounds loop doesn't care whether it reads or writes. Here it writes 1, 2, 3, … into an empty `m × n` matrix, so the result shows the visiting order.

```python
def spiral_fill(m: int, n: int) -> list[list[int]]:
    grid = [[0] * n for _ in range(m)]     # not [[0] * n] * m: that shares one row
    top, bottom, left, right = 0, m - 1, 0, n - 1
    k = 1
    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            grid[top][c] = k; k += 1
        top += 1
        for r in range(top, bottom + 1):
            grid[r][right] = k; k += 1
        right -= 1
        if top <= bottom:                  # a row is left to walk back along
            for c in range(right, left - 1, -1):
                grid[bottom][c] = k; k += 1
            bottom -= 1
        if left <= right:                  # a column is left to walk back up
            for r in range(bottom, top - 1, -1):
                grid[r][left] = k; k += 1
            left += 1
    return grid

for row in spiral_fill(4, 5):
    print(row)
# [1, 2, 3, 4, 5]
# [14, 15, 16, 17, 6]
# [13, 20, 19, 18, 7]
# [12, 11, 10, 9, 8]
```

```typescript
function spiralFill(m: number, n: number): number[][] {
  const grid = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  let top = 0, bottom = m - 1, left = 0, right = n - 1;
  let k = 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) grid[top][c] = k++;
    top++;
    for (let r = top; r <= bottom; r++) grid[r][right] = k++;
    right--;
    if (top <= bottom) {                   // a row is left to walk back along
      for (let c = right; c >= left; c--) grid[bottom][c] = k++;
      bottom--;
    }
    if (left <= right) {                   // a column is left to walk back up
      for (let r = bottom; r >= top; r--) grid[r][left] = k++;
      left++;
    }
  }
  return grid;
}

console.log(spiralFill(4, 5).map((row) => row.join(" ")).join("\n"));
// 1 2 3 4 5
// 14 15 16 17 6
// 13 20 19 18 7
// 12 11 10 9 8
```

Try `spiral_fill(3, 1)` without the two checks: the single column is walked down by leg 2 and then up again by leg 4, writing 4 and 5 over cells already filled.

**Clearing rows and columns with two sets.** The O(m + n) version, which is the clearest to write first; the O(1) version keeps the same two passes and moves the sets into the first row and column, as in the steps above.

```python
def clear_zero_lines(matrix: list[list[int]]) -> None:
    zero_rows, zero_cols = set(), set()
    for r, row in enumerate(matrix):       # pass 1: read only
        for c, v in enumerate(row):
            if v == 0:
                zero_rows.add(r)
                zero_cols.add(c)
    for r, row in enumerate(matrix):       # pass 2: write only
        for c in range(len(row)):
            if r in zero_rows or c in zero_cols:
                row[c] = 0

grid = [[3, 1, 4, 1], [5, 0, 2, 6], [5, 3, 5, 0], [9, 7, 9, 3]]
clear_zero_lines(grid)
print(grid)  # [[3, 0, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [9, 0, 9, 0]]
```

```typescript
function clearZeroLines(matrix: number[][]): void {
  const zeroRows = new Set<number>(), zeroCols = new Set<number>();
  matrix.forEach((row, r) => row.forEach((v, c) => {   // pass 1: read only
    if (v === 0) { zeroRows.add(r); zeroCols.add(c); }
  }));
  matrix.forEach((row, r) => {                          // pass 2: write only
    for (let c = 0; c < row.length; c++) if (zeroRows.has(r) || zeroCols.has(c)) row[c] = 0;
  });
}

const board = [[3, 1, 4, 1], [5, 0, 2, 6], [5, 3, 5, 0], [9, 7, 9, 3]];
clearZeroLines(board);
console.log(board); // [ [ 3, 0, 4, 0 ], [ 0, 0, 0, 0 ], [ 0, 0, 0, 0 ], [ 9, 0, 9, 0 ] ]
```

Keeping the reading pass and the writing pass apart is the whole trick; the in-place version only changes where the notes live.

### Which problems use it

| Problem | Technique |
|---|---|
| Rotate Image | Transpose, then reverse each row |
| Spiral Matrix | Four shrinking bounds, with the checks before the bottom and left legs |
| Set Matrix Zeroes | First row and column as notes, plus two flags |

## Pitfalls

- **Transposing every pair.** `for c in range(n)` instead of `range(r + 1, n)` swaps each pair twice and leaves the matrix unchanged. Swap only above the diagonal.
- **"In place" that isn't.** In Python, `matrix = [list(row) for row in zip(*matrix)]` binds a new list to the local name and the caller's matrix never changes. `matrix[:] = …` does change the caller's list, but it still builds a full copy first, so it isn't O(1) space.
- **Rows that are the same object.** `[[0] * n] * m` in Python and `new Array(m).fill([])` in TypeScript put one shared row in every slot, so writing one cell writes the whole column. Build each row separately.
- **The missing checks in the spiral.** Without `if top <= bottom` and `if left <= right`, a matrix with a single middle row or column visits cells twice. Test a 1 × n and an m × 1 matrix.
- **Writing the notes too early.** In the O(1) markers method, check whether the first row and column hold zeros **before** writing any note into them, and clear them **after** all the other cells. Mixing up either order gives wrong rows or columns of zeros.

## Self-check

1. Where does cell `(1, 3)` of a 5 × 5 matrix go after a quarter turn clockwise? After a half turn?
2. Why do the two steps "transpose, then reverse each row" give a clockwise turn, and what do you change to turn anticlockwise?
3. A matrix has 3 rows and 6 columns. Which leg of the spiral would visit cells twice if the check before it were missing?
4. In the O(1) Set Matrix Zeroes method, why must the flags for the first row and column be saved before the first scan?
5. A board must be updated so each cell's new value depends on its neighbours' **old** values, in place. What can you do instead of copying the board?

<details>
<summary>Answers</summary>

1. `(r, c) → (c, n − 1 − r)` gives `(3, 5 − 1 − 1) = (3, 3)`. A half turn gives `(n − 1 − r, n − 1 − c) = (3, 1)`.
2. The transpose sends `(r, c)` to `(c, r)`; reversing each row then sends `(c, r)` to `(c, n − 1 − r)`, which is the clockwise rule. For anticlockwise, flip the order of the rows instead of reversing each row: `(c, r)` goes to `(n − 1 − c, r)`.
3. After the outer ring, `top = 1`, `bottom = 1`, `left = 1`, `right = 4`: one row is left. Leg 1 walks it and makes `top = 2 > bottom`. Without the check, leg 3 would walk the same row back from right to left.
4. The first scan writes notes (zeros) into the first row and column. After that you can't tell a note from a 0 that was there from the start, and an original 0 there means the whole first row or column must be cleared.
5. Encode both states in each cell: for example, a value that means "was alive, now dead", or the new state in a spare bit (`new << 1 | old`). Read only the old part while updating, then decode every cell in a final pass.

</details>

## Related

- [Math for coding interviews](math-for-coding-interviews.md): the other half of this topic: digits and carries, fast powers, long multiplication and cycles.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): a grid as a graph, the four direction steps, and storing a cell as `r * cols + c`.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): flood fill, which also marks cells inside the grid instead of keeping a visited set.
- [Two pointers](../03-two-pointers/two-pointers.md): reversing a row in place is two pointers moving towards each other.
- [Binary search](../06-binary-search/binary-search.md): a matrix that reads as one sorted list, and turning a flat position back into `(r, c)`.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): building a grid without shared rows in both languages.

## References

- [zip (Python docs)](https://docs.python.org/3/library/functions.html#zip): pairs up items from several iterables; `zip(*matrix)` gives the columns of a matrix, that is, its transpose.
- [Mutable sequence types (Python docs)](https://docs.python.org/3/library/stdtypes.html#mutable-sequence-types): `list.reverse()` reverses a list in place, and slice assignment `s[:] = t` replaces its contents.
- [How do I create a multidimensional list? (Python FAQ)](https://docs.python.org/3/faq/programming.html#how-do-i-create-a-multidimensional-list): why `[[0] * n] * m` shares one row, and how to build the rows separately.
- [Array.prototype.reverse() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reverse): reverses an array in place and returns the same array.
- [Array.prototype.fill() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/fill): filling with an object puts the same reference in every slot.
