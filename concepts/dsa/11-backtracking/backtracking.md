---
title: Backtracking
track: dsa
section: 11-backtracking
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Backtracking

> **TL;DR:** Backtracking builds an answer one choice at a time. After each choice it recurses to make the next one, and when it comes back it undoes the choice and tries the next option: choose, explore, undo. The choices form a decision tree, and backtracking walks it depth first, cutting off (pruning) any branch that can no longer lead to a valid answer. The tree is exponential, so the cost is roughly the number of nodes visited times the work per node, and good pruning is what keeps it fast enough.

## Why it matters

Some problems ask for **every** answer that obeys a set of rules: every subset with a given sum, every way to place queens, every way to cut a string into palindromes. Others ask whether **any** such answer exists, like a word hidden in a grid of letters. There is often no clever formula. You have to search.

Generating every complete candidate and then checking it works, but wastes most of its time: with 8 queens, one per row, there are 8⁸ ≈ 16.8 million full boards to check. Backtracking checks the rules while it builds. A queen that is attacked by the ones already placed ends that branch at once, so the search visits only 2,057 partial boards to find all 92 solutions.

The tell in the wording is "return **all** combinations / permutations / ways / placements", or "can you **find** a path or arrangement that…", together with small limits: n up to about 10 to 20, a 6 × 6 board, a word of 15 letters. Limits that small mean the expected solution is exponential ([Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md#from-constraints-to-the-expected-complexity)).

## How it works

### A tree of decisions

Describe the answer as a sequence of decisions: which letter goes next, which number to add, which column holds the queen of this row. Then:

- The **root** is the empty answer, before any decision.
- Each **level** of the tree makes one more decision. Each child of a node is one option for that decision.
- A **leaf** is either a complete answer or a dead end where no option is allowed.
- The **path** from the root to a node is the partial answer built so far.

Backtracking walks this tree depth first, the same order as a recursive tree traversal. The tree is never stored. It exists only as the recursion: the call stack holds the path from the root to the current node ([Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md)).

### Choose, explore, undo

Every backtracking function has the same shape:

1. **Is the answer complete?** If so, record a copy of it and return.
2. For each option at this level:
   1. **Prune:** if the option breaks a rule, or can't lead to a valid answer, skip it.
   2. **Choose:** apply it to the shared state (append to the path, mark a cell, add a column to a set).
   3. **Explore:** recurse to make the next decision.
   4. **Undo:** reverse exactly what the choose step changed, so the state is back to how it was before this option.

The undo step is what makes it *back*tracking. One path, one board and one set of used items are shared by the whole search. Undoing each change on the way back means the next option starts from a clean state, without copying anything.

Here is the template on a small problem: every string of `n` letters from `a` and `b` with no two `b`s side by side.

```python
def no_double_b(n: int) -> list[str]:
    results, path = [], []

    def backtrack() -> None:
        if len(path) == n:                    # a complete answer
            results.append("".join(path))     # store a copy, not path itself
            return
        for letter in "ab":
            if letter == "b" and path and path[-1] == "b":
                continue                      # prune: this branch can't succeed
            path.append(letter)               # choose
            backtrack()                       # explore
            path.pop()                        # undo

    backtrack()
    return results

print(no_double_b(3))  # ['aaa', 'aab', 'aba', 'baa', 'bab']
```

```typescript
function noDoubleB(n: number): string[] {
  const results: string[] = [], path: string[] = [];
  const backtrack = (): void => {
    if (path.length === n) {                 // a complete answer
      results.push(path.join(""));           // store a copy, not path itself
      return;
    }
    for (const letter of "ab") {
      if (letter === "b" && path[path.length - 1] === "b") continue; // prune
      path.push(letter);                     // choose
      backtrack();                           // explore
      path.pop();                            // undo
    }
  };
  backtrack();
  return results;
}
console.log(noDoubleB(3)); // [ 'aaa', 'aab', 'aba', 'baa', 'bab' ]
```

Without the pruning line, the tree has 2ⁿ leaves and you'd filter them at the end. With it, a branch dies the moment it would put two `b`s together: for n = 10, 144 strings are built instead of 1,024 candidates checked.

### Pruning

Pruning means skipping a branch as soon as you can prove it holds no answer. A check at depth 2 removes the whole subtree under that node, which can be most of the tree. The usual checks:

| Check | Example |
|---|---|
| A rule is already broken | The new queen is attacked; the new piece isn't a palindrome; two `b`s in a row |
| A budget is already spent | The running sum is above the target |
| Not enough is left | Fewer items remain than the answer still needs |
| The input can't contain the answer | The grid holds fewer `E`s than the word does |

**Sorting the options** makes budget checks stronger. When the numbers are in increasing order and one of them already overshoots the target, every later one overshoots too, so you can stop the loop (`break`) instead of skipping one option (`continue`). Here the search picks distinct numbers from `[1, 2, 3, 4]` that add up to 5, each number larger than the one before:

![Decision tree for picking numbers from 1, 2, 3, 4 that add up to 5: two branches reach exactly 5, four go over 5 and are cut, and one is never tried because the loop stopped](diagrams/pruned-decision-tree.drawio.svg)

Each branch ends as soon as its sum passes 5, and because the numbers are sorted, `[1, 2, 3]` going over means `[1, 2, 4]` would too, so it is never built.

Prune **before** the recursive call, not at the top of the next one. Checking first costs one comparison; recursing first costs a function call per dead child.

### Constraints you can check in O(1)

The rules are checked at every node, so they must be cheap. Keep a small record of what the current path has used, updated on choose and undone on undo, instead of rescanning the path.

The N-Queens problem places n queens on an n × n board so that none attacks another (same row, column or diagonal). Put one queen per row, so rows can never clash. Then track three sets:

- **Columns** in use.
- **Diagonals** going down to the right: every square on one has the same `row - col`.
- **Diagonals** going down to the left: every square on one has the same `row + col`.

On a 4 × 4 board, each square shows `row - col, row + col`:

| | col 0 | col 1 | col 2 | col 3 |
|---|---|---|---|---|
| row 0 | 0, 0 | −1, 1 | −2, 2 | −3, 3 |
| row 1 | 1, 1 | 0, 2 | −1, 3 | −2, 4 |
| row 2 | 2, 2 | 1, 3 | 0, 4 | −1, 5 |
| row 3 | 3, 3 | 2, 4 | 1, 5 | 0, 6 |

A square is safe when its column, its `row - col` and its `row + col` are all unused: three set lookups instead of a scan of the board. Placing a queen adds three numbers; removing it takes them out again.

### On a grid

To find a word in a grid of letters, the decision at each step is which neighbour to step to next. The rule "each cell at most once in the same walk" needs a record of the cells on the current path. The cheap way is to mark the cell in the grid itself (overwrite it with `#`) before exploring, and put the letter back afterwards. A cell that holds `#` can never match a letter, so the "already used" check is free. A set of `(row, col)` pairs works too, at the cost of hashing.

Unlike a flood fill, which marks every cell it reaches for good, the mark must be **removed** on the way back. A cell that is useless for this path may be exactly what a different path needs.

### Cutting a sequence

Some problems choose **where to cut** rather than which item to take. To split a string into pieces that are all palindromes, the decision at position `i` is where the next piece ends: try every end `j` from `i` onwards, and recurse from `j + 1` only if the piece from `i` to `j` is a palindrome. The same shape splits a string into dictionary words or a digit string into valid numbers.

### What it costs

**Time** is about the number of nodes visited times the work per node. Without pruning that's the size of the whole tree:

| Search | Tree size | n = 10 |
|---|---|---|
| Keep or drop each of n items | 2ⁿ leaves | 1,024 |
| Order n items | n! leaves | 3,628,800 |
| Choose from b options at each of d steps | bᵈ leaves | 4¹⁰ ≈ 10⁶ for b = 4, d = 10 |

Then add the cost of copying each answer into the results, often O(n) per answer. For "return all" problems the output itself is often exponential, and no algorithm can be faster than writing it out. Pruning can't beat that bound, but it can make the search far smaller than the full tree, as N-Queens shows.

Searching a grid of R × C cells for a word of length L costs O(R · C · 3ᴸ) in the worst case: every cell can start a walk, and after the first step each cell has at most 3 neighbours that aren't the one you came from.

**Space** is the depth of the tree: the recursion and the path are O(depth), plus whatever records you keep (sets, marks). The output list isn't usually counted.

### How to spot it

- The problem asks for **all** arrangements, or whether **one** exists, and gives no structure to exploit beyond "try things".
- Each answer is built from a **sequence of small choices**.
- The limits are **small** (n ≤ 20, boards up to 9 × 9).
- Some choices make the rest **impossible**, so whole branches can be cut.

If the question asks only **how many** answers, or for the **best** one, check whether the same subproblems repeat. If they do, caching their answers turns the search into dynamic programming.

### Which problems use it

| Problem | Decision at each level | Pruning |
|---|---|---|
| Subsets, Combination Sum, Permutations and their variants | Which item to take next | Sum over target; skip repeated values |
| Letter Combinations of a Phone Number | Which letter for this digit | None needed: every path is an answer |
| Generate Parentheses | Add `(` or `)` | `)` only while one is open; `(` only while fewer than n |
| Word Search | Which neighbour to step to | Wrong letter, used cell, off the grid |
| Palindrome Partitioning | Where the next piece ends | The piece isn't a palindrome |
| N Queens | Which column for this row's queen | Column or diagonal already attacked |

How the shapes in the first row differ, and how they avoid repeated answers: [Subsets, combinations and permutations](subsets-combinations-and-permutations.md).

## In practice

**Counting N-Queens solutions.** One queen per row; three sets make the safety check O(1):

```python
def count_queens(n: int) -> int:
    cols, diag, anti = set(), set(), set()   # columns and diagonals already attacked

    def place(row: int) -> int:
        if row == n:
            return 1                         # every row has a queen
        found = 0
        for col in range(n):
            if col in cols or row - col in diag or row + col in anti:
                continue                     # attacked: prune
            cols.add(col); diag.add(row - col); anti.add(row + col)
            found += place(row + 1)
            cols.remove(col); diag.remove(row - col); anti.remove(row + col)
        return found

    return place(0)

print(count_queens(8))  # 92
```

```typescript
function countQueens(n: number): number {
  const cols = new Set<number>(), diag = new Set<number>(), anti = new Set<number>();
  const place = (row: number): number => {
    if (row === n) return 1;                 // every row has a queen
    let found = 0;
    for (let col = 0; col < n; col++) {
      if (cols.has(col) || diag.has(row - col) || anti.has(row + col)) continue; // attacked
      cols.add(col); diag.add(row - col); anti.add(row + col);
      found += place(row + 1);
      cols.delete(col); diag.delete(row - col); anti.delete(row + col);
    }
    return found;
  };
  return place(0);
}
console.log(countQueens(8)); // 92
```

To return the boards instead of a count, also keep the column of each row's queen in a list, and build the strings when `row == n`.

**Finding a word's path in a grid.** It returns the cells that spell the word, or nothing. The cell is marked before exploring and restored after:

```python
def find_path(board: list[list[str]], word: str) -> list[tuple[int, int]] | None:
    rows, cols = len(board), len(board[0])
    path = []

    def walk(r: int, c: int, i: int) -> bool:
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[i]:
            return False                     # off the grid, used, or the wrong letter
        path.append((r, c))
        if i == len(word) - 1:
            return True
        board[r][c] = "#"                    # choose: mark the cell as used
        found = any(walk(r + dr, c + dc, i + 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        board[r][c] = word[i]                # undo: free the cell again
        if not found:
            path.pop()
        return found

    for r in range(rows):
        for c in range(cols):
            if walk(r, c, 0):
                return path
    return None

grid = [list("BAKE"), list("ROSE"), list("DUST")]
print(find_path(grid, "SOAK"))   # [(1, 2), (1, 1), (0, 1), (0, 2)]
print(find_path(grid, "ROSES"))  # None: the last S would reuse a cell
```

```typescript
function findPath(board: string[][], word: string): [number, number][] | null {
  const rows = board.length, cols = board[0].length;
  const path: [number, number][] = [];
  const walk = (r: number, c: number, i: number): boolean => {
    if (r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] !== word[i]) return false;
    path.push([r, c]);
    if (i === word.length - 1) return true;
    board[r][c] = "#";                       // choose: mark the cell as used
    const found = walk(r + 1, c, i + 1) || walk(r - 1, c, i + 1) || walk(r, c + 1, i + 1) || walk(r, c - 1, i + 1);
    board[r][c] = word[i];                   // undo: free the cell again
    if (!found) path.pop();
    return found;
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) if (walk(r, c, 0)) return path;
  return null;
}
const grid = ["BAKE", "ROSE", "DUST"].map((row) => row.split(""));
console.log(findPath(grid, "SOAK"));  // [ [ 1, 2 ], [ 1, 1 ], [ 0, 1 ], [ 0, 2 ] ]
console.log(findPath(grid, "ROSES")); // null
```

`any(...)` and `||` stop at the first neighbour that succeeds, so the search ends as soon as one path is found. Two cheap checks before the search help on hard inputs: if the grid holds fewer copies of some letter than the word needs, return at once; and if the word's last letter is rarer in the grid than its first, search for the reversed word, which starts from fewer cells.

## Pitfalls

- **Storing the path instead of a copy.** `results.append(path)` stores a reference to the one shared list, which is empty again when the search ends, so every result comes out as `[]`. Append `path[:]` or `list(path)` in Python, `[...path]` in TypeScript.
- **An undo that doesn't match the choose.** Every change made before the recursive call must be reversed after it, on every path out. A `return` or `continue` placed between the choose and the undo leaves a cell marked or a column taken, and later branches quietly go wrong.
- **Pruning too late, or not at all.** Recursing first and checking at the top of the next call still works, but each dead child costs a call. Missing pruning altogether turns a fast search into the full exponential tree.
- **Using a visited set that is never cleared.** On a grid, a global visited set from flood fill blocks cells that a different path needs. Remove a cell when you backtrack out of it.
- **Rebuilding expensive state at each node.** Rescanning the whole board to see if a square is attacked makes every node O(n²). Keep sets or counters that are updated in O(1) on choose and undo.

## Self-check

1. What are the three steps done for each option, and why is the third one needed?
2. Picking numbers that add up to a target, why does sorting the numbers let you `break` instead of `continue` when one is too big?
3. On an n × n board, how do you tell in O(1) whether two squares are on the same diagonal?
4. A word search keeps one visited set for the whole search and never removes cells from it. Why does it return `false` for the grid `[["A", "A"], ["B", "C"]]` and the word `"AAB"`?
5. Why can't pruning make "return every subset" faster than O(2ⁿ)?

<details>
<summary>Answers</summary>

1. Choose (apply the option to the shared state), explore (recurse), undo (reverse the change). Without the undo, the state still holds this option when the loop tries the next one, so later branches start from a wrong partial answer.
2. In sorted order, every number after a too-big one is at least as big, so it would overshoot too. One comparison ends the whole rest of the loop.
3. Squares on the same down-right diagonal have equal `row - col`; on the same down-left diagonal, equal `row + col`. Keep the used values in two sets.
4. The search starts at the top-left A, steps to the top-right A, and finds no B next to it, so that start fails. Both A cells stay in the set. The real path starts at the top-right A, goes left to the other A, then down to the B, but both A cells are already "used", so it is never found. Removing each cell from the set when backtracking out of it fixes it.
5. There are 2ⁿ subsets in the answer, and each one has to be written out. Pruning only removes branches that hold no answer, and here every branch holds one.

</details>

## Related

- [Subsets, combinations and permutations](subsets-combinations-and-permutations.md): the three classic shapes of the decision tree, and how to skip repeated answers.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): the recursion backtracking runs on, and its stack depth.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why O(2ⁿ) and O(n!) fit only small limits.
- [Stacks](../05-stack/stacks.md): the counting rule that builds only balanced bracket strings, a backtracking search with pruning.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the O(1) membership checks used for columns, diagonals and visited cells.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): when the same partial state comes back, caching it turns backtracking into DP.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): subset sums and splitting a string, counted or decided without listing every answer.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): DFS on graphs, which marks nodes visited for good instead of undoing each step.
- [Eulerian paths](../13-advanced-graphs/eulerian-paths.md): rebuilding an itinerary in O(E) with Hierholzer instead of backtracking at dead ends.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): committing to one choice per step when it is provably safe, instead of trying them all.

## References

- [A Short Introduction to the Art of Programming, chapter 9: the problem of eight queens (E. W. Dijkstra, EWD 316)](https://www.cs.utexas.edu/~EWD/transcriptions/EWD03xx/EWD316.9.html): builds the backtracking search for eight queens step by step, including the column and diagonal arrays.
- [Dancing links (D. E. Knuth, arXiv cs/0011047)](https://arxiv.org/abs/cs/0011047): making each step of a depth-first search reversible with cheap local operations, applied to N-Queens and tiling puzzles.
- [A000170: number of ways to place n non-attacking queens on an n × n board (OEIS)](https://oeis.org/A000170): the solution counts, such as 92 for n = 8.
- [Why did changing list 'y' also change list 'x'? (Python FAQ)](https://docs.python.org/3/faq/programming.html#why-did-changing-list-y-also-change-list-x): why appending the shared path stores a reference, not a copy.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
