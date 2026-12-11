---
title: Grid and two-sequence DP
track: dsa
section: 15-2d-dynamic-programming
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Grid and two-sequence DP

> **TL;DR:** When one index can't describe a subproblem, use two. On a grid, `dp[r][c]` is the answer for the cell in row `r`, column `c`. For two strings, `dp[i][j]` is the answer for the first `i` characters of one and the first `j` of the other. Each cell is built from a few neighbours that are already filled (above, left, and the upper-left diagonal), so you fill the table row by row and read the answer in the bottom-right corner. That costs O(m · n) time, and O(n) space if you keep only one row.

## Why it matters

A large family of interview problems is one table away from solved: counting routes across a board, the cheapest path through a grid of costs, the longest common subsequence of two strings, the fewest edits that turn one word into another, whether a pattern matches a string. The same table also sits behind real tools: `diff` lines up two files with a longest common subsequence, spell checkers rank suggestions by edit distance, and DNA alignment uses the same recurrence with scores.

The tell in the wording: **two strings** or **two lists** compared position by position; a **grid** walked in a fixed direction; "the **minimum number of operations** to turn A into B"; "**how many ways**"; "**does it match**". The limits help too: two strings of up to 1,000 characters means up to 10⁶ cells, which is the expected O(m · n) ([Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md)).

## How it works

### Two indices, the same recipe

The method is the one from [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): name the state, write the recurrence from the last choice, set the base cases, pick an order, say where the answer is. The only change is that the state has two numbers:

| Step | Grid | Two strings `a` (length m) and `b` (length n) |
|---|---|---|
| State | `dp[r][c]`: the answer for paths that end at cell (r, c) | `dp[i][j]`: the answer for the prefixes `a[:i]` and `b[:j]` |
| Last choice | the last move came from above or from the left | what happened to the last characters, `a[i − 1]` and `b[j − 1]` |
| Base cases | the first row and the first column, which have only one way in | row 0 and column 0: one of the prefixes is empty |
| Order | row by row, left to right | row by row, left to right |
| Answer | `dp[R − 1][C − 1]` | `dp[m][n]` |

![Three small tables: in a grid a cell reads the cells above and to its left; in a two-string table it also reads the diagonal; in a range table it reads every shorter range inside it](diagrams/dp-table-shapes.drawio.svg)

The left and middle tables are the grid and two-string shapes: every cell reads only cells above it or to its left, which is why filling row by row, left to right, always has them ready.

### Paths in a grid

A token moves only right or down. Every path into cell (r, c) arrives either from (r − 1, c) or from (r, c − 1), and those two groups don't overlap, so:

- **Count the paths:** `dp[r][c] = dp[r − 1][c] + dp[r][c − 1]`. The first row and first column are all 1: there is one straight way along an edge.
- **Cheapest path:** `dp[r][c] = cost[r][c] + min(dp[r − 1][c], dp[r][c − 1])`.
- **Blocked cells:** a blocked cell gets 0 paths (or ∞ cost), and the recurrence carries that on by itself.

The cheapest path through this grid of costs, moving right or down:

| cost | c0 | c1 | c2 | c3 |
|---|---|---|---|---|
| r0 | 2 | 7 | 1 | 3 |
| r1 | 4 | 1 | 5 | 2 |
| r2 | 6 | 3 | 1 | 4 |

The filled table, where each cell is its own cost plus the smaller of the cell above and the cell to its left:

| dp | c0 | c1 | c2 | c3 |
|---|---|---|---|---|
| r0 | 2 | 9 | 10 | 13 |
| r1 | 6 | 7 | 12 | 14 |
| r2 | 12 | 10 | 11 | **15** |

The answer is 15, along 2 → 4 → 1 → 3 → 1 → 4. Look at (1, 1): from above costs 9, from the left costs 6, so it takes 6 + 1 = 7. The route along the top row looks cheap at first (the 1 at (0, 2)) but ends dearer.

This works only because the moves go in one direction: nothing can come back to a cell, so a cell's answer never depends on a cell filled after it. When moves can go in all four directions, see [memoised search on a grid](#memoised-search-when-there-is-no-fixed-order) below.

### Two strings: a table of prefixes

For two strings, `dp[i][j]` describes `a[:i]` and `b[:j]`, the first `i` and `j` characters. The table has **m + 1 rows and n + 1 columns**, because 0 characters is a prefix too, and it is the base case. The cost of this is an off-by-one you must get used to: cell (i, j) looks at the characters `a[i − 1]` and `b[j − 1]`.

**Longest common subsequence (LCS).** A subsequence keeps characters in order but may skip some. Compare the last characters of the two prefixes:

- If `a[i − 1] == b[j − 1]`, use that character in the answer: `dp[i][j] = dp[i − 1][j − 1] + 1`.
- If not, at least one of them isn't in the answer, so drop one and keep the better result: `dp[i][j] = max(dp[i − 1][j], dp[i][j − 1])`.
- Base cases: row 0 and column 0 are 0, since an empty string shares nothing.

For `BREAD` (rows) and `BEARD` (columns):

| | "" | B | E | A | R | D |
|---|---|---|---|---|---|---|
| **""** | 0 | 0 | 0 | 0 | 0 | 0 |
| **B** | 0 | 1 | 1 | 1 | 1 | 1 |
| **R** | 0 | 1 | 1 | 1 | 2 | 2 |
| **E** | 0 | 1 | 2 | 2 | 2 | 2 |
| **A** | 0 | 1 | 2 | 3 | 3 | 3 |
| **D** | 0 | 1 | 2 | 3 | 3 | **4** |

The answer, 4, is `BEAD`. Every number that goes up by one from its diagonal neighbour is a matching pair of letters: B with B, E with E, A with A, D with D.

**Edit distance.** The fewest single-character edits (insert, delete, replace) that turn `a` into `b`. Again, look at the last characters:

- If they are equal, they cost nothing: `dp[i][j] = dp[i − 1][j − 1]`.
- If not, the last edit was one of three, each costing 1:
  - **replace** `a[i − 1]` with `b[j − 1]`: `dp[i − 1][j − 1] + 1`,
  - **delete** `a[i − 1]`: `dp[i − 1][j] + 1`,
  - **insert** `b[j − 1]` at the end: `dp[i][j − 1] + 1`,
  
  and `dp[i][j]` is the smallest of the three.
- Base cases: `dp[i][0] = i` (delete everything) and `dp[0][j] = j` (insert everything).

![Edit distance table from LOVE to MOVIE, with the cheapest path from the top-left 0 to the bottom-right 2 shaded green](diagrams/edit-distance-table.drawio.svg)

Follow the green cells: each diagonal step is a match (free) or a replace (+1), each step right is an insert, and each step down would be a delete. The answer, 2, is one replace (L → M) and one insert (I).

This recurrence is the Levenshtein distance, and the table method for it is due to Wagner and Fischer (1974). Give the three edits different costs and it becomes the sequence alignment used in biology.

### Matching problems

The same prefix table answers yes-or-no and how-many questions. Only the recurrence changes:

| Problem | `dp[i][j]` means | Recurrence | Base case |
|---|---|---|---|
| Interleaving String | the first `i + j` characters of `s3` can be made from `s1[:i]` and `s2[:j]` | the character `s3[i + j − 1]` came last from `s1` (`dp[i − 1][j]` and it equals `s1[i − 1]`) or from `s2` (`dp[i][j − 1]` and it equals `s2[j − 1]`) | `dp[0][0] = true`; if the lengths don't add up, the answer is `false` at once |
| Distinct Subsequences | the number of ways `t[:j]` appears in `s[:i]` | skip `s[i − 1]`: `dp[i − 1][j]`; plus, if `s[i − 1] == t[j − 1]`, use it: `dp[i − 1][j − 1]` | `dp[i][0] = 1`: the empty string appears once in anything |
| Regular expression with `.` and `*` | `p[:j]` matches all of `s[:i]` | if `p[j − 1]` is `*`: use the pair zero times (`dp[i][j − 2]`) or, if `p[j − 2]` matches `s[i − 1]`, once more (`dp[i − 1][j]`); otherwise the characters must match and `dp[i − 1][j − 1]` | `dp[0][0] = true`; `dp[0][j]` is true only if `p[:j]` is all `x*` pairs |

In each one, `dp[i][j]` asks about **whole prefixes**, and the recurrence asks "what happened to the last character?". When a problem compares two sequences and you are stuck, write `dp[i][j]` for the two prefixes and try that question first.

### Memoised search when there is no fixed order

Sometimes the state is a cell, but moves go in every direction, so no row-by-row order works. The longest strictly increasing path in a grid is the classic case: from a cell you may step to any of four neighbours with a larger value.

The trick is that "strictly increasing" makes cycles impossible: a path can't come back to a value it has passed. So `best(r, c) = 1 + max(best(neighbour))` over larger neighbours is a well-defined recursion, and caching it means each cell is computed once. That is a depth-first search with memoisation: O(R · C) time, and a stack as deep as the longest path. Without the cache, the same cells are explored again from every path that reaches them, which is exponential. (Another way: process the cells from the largest value to the smallest, which is a topological order of the "can step to" graph.)

### Saving space

Each row reads only the row above it, so two rows are enough, and often one:

- **Grid paths:** one array, updated left to right. Before `row[c]` is updated, it still holds the value from the row above; `row[c − 1]` already holds this row's value. So `row[c] += row[c − 1]` is exactly "above plus left".
- **Two strings:** a cell also needs the diagonal, `dp[i − 1][j − 1]`, which the update to `row[j − 1]` has just overwritten. Save it in a variable before you overwrite it. Here for edit distance, where `f` is the recurrence above:

```python
row = list(range(n + 1))                      # row 0: dp[0][j] = j
for i in range(1, m + 1):
    diag, row[0] = row[0], i                  # diag = dp[i − 1][0]; row[0] = dp[i][0] = i
    for j in range(1, n + 1):
        # reads diagonal, above (old row[j]) and left (new row[j − 1]);
        # the old row[j] becomes the next cell's diagonal
        diag, row[j] = row[j], f(diag, row[j], row[j - 1])
```

That takes memory from O(m · n) to O(n), or O(min(m, n)) if you swap the strings so the shorter one sets the row length. The price is that you can no longer walk back through the table to recover the actual subsequence or list of edits. (Hirschberg's algorithm recovers it in linear space by splitting the problem in half, but interviews rarely need it.)

### Getting the answer itself back

To return the subsequence or the edits, keep the full table and walk back from the corner `(m, n)`: at each cell, ask which neighbour produced its value, step there, and record what that step meant. A diagonal step on equal letters adds that letter to the LCS; a step that came from `max` of above or left adds nothing. The walk collects the answer backwards, so reverse it at the end. The LCS example below does this.

### What it costs

There are (m + 1) × (n + 1) cells and each does O(1) work, so time is O(m · n). The full table is O(m · n) space; one row is O(n). Top-down recursion with a cache costs the same in time but also uses a call stack up to m + n deep, which is past Python's default limit of 1,000 for strings of a few hundred characters each.

### Which problems use it

| Problem | State | Each cell reads |
|---|---|---|
| Unique Paths | paths to (r, c) | above + left |
| Longest Common Subsequence | LCS of `a[:i]` and `b[:j]` | diagonal + 1 on a match, else the best of above and left |
| Edit Distance | edits to turn `a[:i]` into `b[:j]` | diagonal on a match, else 1 + the smallest of diagonal, above, left |
| Interleaving String | can `s1[:i]` and `s2[:j]` make the first `i + j` of `s3` | above or left, if the characters fit |
| Distinct Subsequences | ways `t[:j]` appears in `s[:i]` | above, plus the diagonal on a match |
| Regular Expression Matching | does `p[:j]` match `s[:i]` | the diagonal, or two columns back for a `*` used zero times, or above for one more copy |
| Longest Increasing Path in a Matrix | longest path starting at (r, c) | every larger neighbour, via memoised DFS |

## In practice

**Counting paths around blocked cells, with one row.** `1` marks a blocked cell. Updating `row[c]` in place adds the value from above (still in `row[c]`) to the one from the left (already updated):

```python
def paths_with_blocks(grid: list[list[int]]) -> int:
    cols = len(grid[0])
    row = [0] * cols                 # row[c] = paths to (r, c) for the current row r
    row[0] = 1
    for r in range(len(grid)):
        for c in range(cols):
            if grid[r][c] == 1:
                row[c] = 0           # a blocked cell can't be reached
            elif c > 0:
                row[c] += row[c - 1] # from above (old row[c]) + from the left
    return row[-1]

grid = [[0, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 0, 1],
        [1, 0, 0, 0]]
print(paths_with_blocks(grid))  # 3
```

```typescript
function pathsWithBlocks(grid: number[][]): number {
  const cols = grid[0].length;
  const row: number[] = new Array(cols).fill(0); // row[c] = paths to (r, c) for the current row r
  row[0] = 1;
  for (const cells of grid)
    for (let c = 0; c < cols; c++) {
      if (cells[c] === 1) row[c] = 0;            // a blocked cell can't be reached
      else if (c > 0) row[c] += row[c - 1];      // from above (old row[c]) + from the left
    }
  return row[cols - 1];
}
const grid = [[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0]];
console.log(pathsWithBlocks(grid)); // 3
```

**The longest common subsequence itself, not just its length.** Fill the full table, then walk back from the corner:

```python
def lcs_string(a: str, b: str) -> str:
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]   # dp[i][j]: LCS length of a[:i] and b[:j]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    out, i, j = [], m, n                         # walk back from the corner
    while i > 0 and j > 0:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1]); i -= 1; j -= 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return "".join(reversed(out))

print(lcs_string("BREAD", "BEARD"))  # BEAD
```

```typescript
function lcsString(a: string, b: string): string {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const out: string[] = [];
  let i = m, j = n;                              // walk back from the corner
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { out.push(a[i - 1]); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return out.reverse().join("");
}
console.log(lcsString("BREAD", "BEARD")); // BEAD
```

When several subsequences tie for longest, which one comes back depends on the `>=` in the walk.

**Wildcard matching, where `?` is any one character and `*` is any run of characters.** It is a simpler cousin of `.` and `*` matching: here a star stands alone and can swallow one more character (`dp[i − 1][j]`) or nothing (`dp[i][j − 1]`):

```python
def wildcard_match(s: str, p: str) -> bool:
    """'?' matches one character, '*' matches any run of characters, even an empty one."""
    m, n = len(s), len(p)
    dp = [[False] * (n + 1) for _ in range(m + 1)]   # dp[i][j]: does p[:j] match s[:i]?
    dp[0][0] = True
    for j in range(1, n + 1):
        dp[0][j] = dp[0][j - 1] and p[j - 1] == "*"  # only stars can match the empty string
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == "*":
                dp[i][j] = dp[i][j - 1] or dp[i - 1][j]   # star matches nothing, or one more char
            else:
                dp[i][j] = dp[i - 1][j - 1] and p[j - 1] in (s[i - 1], "?")
    return dp[m][n]

print(wildcard_match("report.pdf", "*.pdf"), wildcard_match("cat", "c?"), wildcard_match("", "**"))
# True False True
```

```typescript
function wildcardMatch(s: string, p: string): boolean {
  const m = s.length, n = p.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<boolean>(n + 1).fill(false));
  dp[0][0] = true;
  for (let j = 1; j <= n; j++) dp[0][j] = dp[0][j - 1] && p[j - 1] === "*";
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = p[j - 1] === "*"
        ? dp[i][j - 1] || dp[i - 1][j]                 // star matches nothing, or one more char
        : dp[i - 1][j - 1] && (p[j - 1] === "?" || p[j - 1] === s[i - 1]);
  return dp[m][n];
}
console.log(wildcardMatch("report.pdf", "*.pdf"), wildcardMatch("cat", "c?"), wildcardMatch("", "**"));
// true false true
```

A plain recursive matcher that tries every way to share characters among the stars works on short inputs but takes exponential time on patterns like `a*a*a*a*b` against a long run of `a`s; the table makes it O(m · n).

## Pitfalls

- **Off by one between the table and the strings.** The table has m + 1 rows; cell (i, j) compares `a[i − 1]` with `b[j − 1]`. Sizing the table m × n, or comparing `a[i]`, either crashes or quietly drops the first character.
- **Forgetting the empty-prefix row and column.** Edit distance needs `dp[i][0] = i` and `dp[0][j] = j`, not zeros. Distinct Subsequences needs `dp[i][0] = 1`. Regex needs row 0 filled for patterns like `a*b*` that match the empty string.
- **Losing the diagonal when saving space.** In a one-row two-string table, `row[j − 1]` has already been overwritten with this row's value when you reach `row[j]`. Keep the old value in a variable, or use two rows.
- **Using one-row space when the answer must be rebuilt.** If the question wants the subsequence or the list of edits, you need the full table (or Hirschberg's method) to walk back.
- **Recursing too deep in Python.** Top-down `dp(i, j)` can nest m + n calls, past the default limit of 1,000. Raise it with `sys.setrecursionlimit` or write it bottom-up.
- **A row-by-row loop when moves go in every direction.** If a cell can depend on cells below or to its right, filling row by row reads values that aren't ready. Use memoised DFS, or sort the cells so each one comes after everything it reads.

## Self-check

1. Why does a two-string table have m + 1 rows instead of m?
2. In the edit distance table, which edit does a step straight down stand for, and why?
3. A robot on a 3 × 3 grid moves right or down, and the centre cell is blocked. How many paths reach the bottom-right corner?
4. In a one-row LCS, why must the diagonal be saved in a variable, when the one-row grid count needs no extra variable?
5. In the longest increasing path, why can memoised DFS give the right answer even though there is no row-by-row order?

<details>
<summary>Answers</summary>

1. Row 0 stands for the empty prefix of the first string. It holds the base cases (an empty string shares nothing, or needs j inserts), and every other row is built from the one above it.
2. A delete. Moving from (i − 1, j) to (i, j) adds one more character of the first string, `a[i − 1]`, while the second-string prefix stays the same, so that character must be removed.
3. 2. The only ways around the centre are along the top and down the right side, or down the left side and along the bottom. In the table: row 0 is 1 1 1, row 1 is 1 0 1, row 2 is 1 1 2.
4. A grid cell reads above and left only. Above is still in `row[c]` and left was just updated, which is what it needs. An LCS cell also reads the upper-left value, `dp[i − 1][j − 1]`, which sat in `row[j − 1]` and was overwritten one step earlier.
5. Each step goes to a strictly larger value, so a path never returns to a cell, and the "longest path from here" graph has no cycles. So `best(cell)` depends only on cells with larger values, and each can be computed once and cached.

</details>

## Related

- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): the recipe (state, recurrence, base cases, order, answer), top-down and bottom-up, and walking back through a table.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): the one-index shapes, such as splitting a prefix and palindromes, that these tables extend.
- [Knapsack problems](knapsack-problems.md): another two-index table, items by capacity.
- [Interval and state-machine DP](interval-and-state-machine-dp.md): tables over ranges `dp[l][r]`, and an extra index for a state.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): the grid DFS that memoisation turns into DP.
- [Topological sort](../12-graphs/topological-sort.md): the order that lets increasing-path DP run without recursion.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): memoisation and Python's recursion limit.

## References

- [MIT 6.006 Lecture 16: Dynamic Programming, Part 2: LCS, LIS, Coins](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-16-dynamic-programming-part-2-lcs-lis-coins/): subproblems over prefixes of several sequences, and parent pointers to recover the answer.
- [Algorithms, chapter 3: Dynamic Programming (Jeff Erickson)](https://jeffe.cs.illinois.edu/teaching/algorithms/book/03-dynprog.pdf): the edit distance recurrence and its table, with the history of Wagner and Fischer's method.
- [Dynamic Programming II (Kleinberg and Tardos lecture slides, Princeton)](https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/06DynamicProgrammingII.pdf): sequence alignment and Hirschberg's linear-space algorithm.
- [Regular Expression Matching Can Be Simple And Fast (Russ Cox)](https://swtch.com/~rsc/regexp/regexp1.html): why backtracking matchers take exponential time on some patterns, and how to avoid it.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
