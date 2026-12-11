---
title: Subsets, combinations and permutations
track: dsa
section: 11-backtracking
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Subsets, combinations and permutations

> **TL;DR:** Most "return all" problems are one of three shapes. **Subsets**: for each item, include it or leave it out (2ⁿ answers). **Combinations**: pick items in index order, so each recursive call only looks at items after the last one picked, which a start index enforces (C(n, k) answers of size k). **Permutations**: fill each position with any item not used yet, which a `used` array tracks (n! answers). With repeated values in the input, sort it first and skip a value equal to the one just tried at the same level, so no answer comes out twice.

## Why it matters

Subsets, Combination Sum, Permutations, their "II" versions with repeated values, and the phone-keypad letters problem are all the same search with small changes. If you know which shape you're in, the code is a short template and the only questions left are the details: may an item be reused, and can the input repeat values? Getting those details wrong is the usual failure: answers listed twice, or answers missing.

## How it works

All three use the backtracking template from [Backtracking](backtracking.md): a shared `path`, and for each option choose, explore, undo. What changes is **which options each level offers**.

| Shape | Each level decides | Options at a level | How many answers, for example |
|---|---|---|---|
| Subsets | Keep item i or not | Include, exclude | 2¹⁰ = 1,024 for n = 10 |
| Combinations of size k | Which item comes next | Items after the last one picked | C(10, 3) = 120 for n = 10, k = 3 |
| Permutations | Which item goes in this position | Every item not used yet | 10! = 3,628,800 for n = 10 |
| One from each group | Which option for group g | Group g's own options | 3⁴ = 81 for 4 groups of 3 |

Each answer is copied into the results, which costs O(n), so subsets take O(n · 2ⁿ) time and permutations O(n · n!). The path and the recursion are O(n) deep.

### Subsets: include or exclude

Go through the items in order and make one yes-or-no decision for each. After n decisions, the path is one subset. The tree is binary and n levels deep, so it has 2ⁿ leaves, one per subset.

There's a second way to write it, which is the one the other shapes grow from. Treat **every node** as a subset, and let each node add one more item, only from the items **after** the last one added. A `start` index carries that rule. Both versions produce the same 2ⁿ subsets, in different orders:

```python
def subsets(nums: list[int]) -> list[list[int]]:
    results, path = [], []

    def decide(i: int) -> None:
        if i == len(nums):                 # every item has been decided
            results.append(path[:])
            return
        path.append(nums[i])               # include nums[i]
        decide(i + 1)
        path.pop()
        decide(i + 1)                      # exclude nums[i]

    decide(0)
    return results

def subsets_loop(nums: list[int]) -> list[list[int]]:
    results, path = [], []

    def extend(start: int) -> None:
        results.append(path[:])            # every node is a subset
        for i in range(start, len(nums)):
            path.append(nums[i])
            extend(i + 1)                  # only items after i from here on
            path.pop()

    extend(0)
    return results

print(subsets([1, 2, 3]))       # [[1, 2, 3], [1, 2], [1, 3], [1], [2, 3], [2], [3], []]
print(subsets_loop([1, 2, 3]))  # [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]
```

```typescript
function subsets(nums: number[]): number[][] {
  const results: number[][] = [], path: number[] = [];
  const decide = (i: number): void => {
    if (i === nums.length) { results.push([...path]); return; } // every item decided
    path.push(nums[i]);                    // include nums[i]
    decide(i + 1);
    path.pop();
    decide(i + 1);                         // exclude nums[i]
  };
  decide(0);
  return results;
}

function subsetsLoop(nums: number[]): number[][] {
  const results: number[][] = [], path: number[] = [];
  const extend = (start: number): void => {
    results.push([...path]);               // every node is a subset
    for (let i = start; i < nums.length; i++) {
      path.push(nums[i]);
      extend(i + 1);                       // only items after i from here on
      path.pop();
    }
  };
  extend(0);
  return results;
}
console.log(subsets([1, 2, 3]));     // [[1,2,3], [1,2], [1,3], [1], [2,3], [2], [3], []]
console.log(subsetsLoop([1, 2, 3])); // [[], [1], [1,2], [1,2,3], [1,3], [2], [2,3], [3]]
```

### Combinations: a start index

A combination is a subset with a condition: exactly k items, or a given sum. The start index is what keeps `[1, 2]` and `[2, 1]` from both appearing. Items are only ever added in index order, so each group of items can be built in exactly one way.

For a fixed size k, record the path when it has k items. You can also prune: if fewer items remain than the path still needs, no answer is down that branch, so the loop stops early.

```python
def choose(items: list[int], k: int) -> list[list[int]]:
    results, path = [], []

    def extend(start: int) -> None:
        if len(path) == k:
            results.append(path[:])
            return
        for i in range(start, len(items) - (k - len(path)) + 1):  # leave room for the rest
            path.append(items[i])
            extend(i + 1)
            path.pop()

    extend(0)
    return results

print(choose([1, 2, 3, 4], 2))  # [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
```

```typescript
function choose(items: number[], k: number): number[][] {
  const results: number[][] = [], path: number[] = [];
  const extend = (start: number): void => {
    if (path.length === k) { results.push([...path]); return; }
    for (let i = start; i <= items.length - (k - path.length); i++) { // leave room for the rest
      path.push(items[i]);
      extend(i + 1);
      path.pop();
    }
  };
  extend(0);
  return results;
}
console.log(choose([1, 2, 3, 4], 2)); // [[1,2], [1,3], [1,4], [2,3], [2,4], [3,4]]
```

For a **target sum**, carry what's left of the target instead of a size. Record the path when it reaches 0, and sort the items first so the loop can stop at the first one that is too big (the pruned tree in [Backtracking](backtracking.md#pruning) is exactly this search).

**Reuse is one character.** When an item may be used again and again, recurse with `extend(i)` instead of `extend(i + 1)`. The next level may pick the same item once more, but still never an earlier one, so each combination is still built only one way. The recursion ends because every pick lowers the remaining target.

### Permutations: a used array

In a permutation, order matters: `[1, 2]` and `[2, 1]` are different answers. So there's no start index. Each position may take **any** item that isn't already in the path, and a `used` array of booleans says which ones are. Mark the item on choose, clear the mark on undo.

```python
def orderings(items: list[str]) -> list[str]:
    results, path, used = [], [], [False] * len(items)

    def extend() -> None:
        if len(path) == len(items):
            results.append("".join(path))
            return
        for i, item in enumerate(items):
            if used[i]:
                continue                   # already placed earlier in this ordering
            used[i] = True
            path.append(item)
            extend()
            path.pop()
            used[i] = False

    extend()
    return results

print(orderings(["x", "y", "z"]))  # ['xyz', 'xzy', 'yxz', 'yzx', 'zxy', 'zyx']
```

```typescript
function orderings(items: string[]): string[] {
  const results: string[] = [], path: string[] = [];
  const used = new Array<boolean>(items.length).fill(false);
  const extend = (): void => {
    if (path.length === items.length) { results.push(path.join("")); return; }
    for (let i = 0; i < items.length; i++) {
      if (used[i]) continue;               // already placed earlier in this ordering
      used[i] = true;
      path.push(items[i]);
      extend();
      path.pop();
      used[i] = false;
    }
  };
  extend();
  return results;
}
console.log(orderings(["x", "y", "z"])); // [ 'xyz', 'xzy', 'yxz', 'yzx', 'zxy', 'zyx' ]
```

A common alternative needs no `used` array: at depth d, swap each item from position d onwards into position d, recurse on d + 1, and swap it back. The items in positions before d are the ones already placed.

### Skipping repeated values

If the input repeats a value, the templates above produce repeated answers. With `[1, 2, 2]`, taking the first 2 or the second 2 gives two subsets `[1, 2]` that are equal. Collecting the answers in a set and removing repeats at the end works, but it still builds every repeat. With thirty copies of one value that's 2³⁰ subsets to throw away.

The fix stops repeats from being built:

1. **Sort** the input, so equal values sit next to each other.
2. At each level, **skip a value equal to the one just tried at the same level**: `if i > start and nums[i] == nums[i - 1]: continue`.

Trying the second 2 at a level where the first 2 was just tried would build the very same subtree again. Going **deeper** with an equal value is fine: `i > start` lets the second 2 follow the first one into the path, which is how `[2, 2]` is built.

![Subsets of 1, 2, 2 built with a start index: every node is a subset, and the second 2 is skipped wherever the first 2 was already tried at the same level](diagrams/subsets-skip-duplicates.drawio.svg)

Six different subsets come out, each once; the two grey branches would have repeated `[2]` and `[1, 2]` along with everything below them.

The same check works for combinations with repeated values:

```python
def choose_distinct(items: list[int], k: int) -> list[list[int]]:
    items = sorted(items)                  # equal values side by side
    results, path = [], []

    def extend(start: int) -> None:
        if len(path) == k:
            results.append(path[:])
            return
        for i in range(start, len(items)):
            if i > start and items[i] == items[i - 1]:
                continue                   # same value at the same level: same subtree
            path.append(items[i])
            extend(i + 1)
            path.pop()

    extend(0)
    return results

print(choose_distinct([2, 1, 2, 3], 2))  # [[1, 2], [1, 3], [2, 2], [2, 3]]
```

```typescript
function chooseDistinct(items: number[], k: number): number[][] {
  const sorted = [...items].sort((a, b) => a - b); // equal values side by side
  const results: number[][] = [], path: number[] = [];
  const extend = (start: number): void => {
    if (path.length === k) { results.push([...path]); return; }
    for (let i = start; i < sorted.length; i++) {
      if (i > start && sorted[i] === sorted[i - 1]) continue; // same value, same level
      path.push(sorted[i]);
      extend(i + 1);
      path.pop();
    }
  };
  extend(0);
  return results;
}
console.log(chooseDistinct([2, 1, 2, 3], 2)); // [[1,2], [1,3], [2,2], [2,3]]
```

Sort numbers in TypeScript with a comparator, `(a, b) => a - b`. The default `sort()` compares them as strings and puts 10 before 9.

Two other forms of the same idea:

- **Include or exclude, with repeats.** After the "include" branch, the "exclude" branch must skip **every** copy of the value, not just this one. Otherwise excluding the first 2 and including the second builds the same subsets as including the first.
- **Permutations, with repeats.** There's no start index, so the rule becomes: use equal values only from left to right. Skip item i when it equals item i − 1 and item i − 1 is **not** in use: `if i > 0 and nums[i] == nums[i - 1] and not used[i - 1]: continue`. The letters of `"aab"` then give `aab`, `aba` and `baa`, once each.

### Which problems use it

| Problem | Shape | The detail that matters |
|---|---|---|
| Subsets | Subsets | Include or exclude, or record every node of the start-index tree |
| Subsets II | Subsets with repeats | Sort; skip an equal value at the same level |
| Combination Sum | Combinations to a target, with reuse | Recurse with `i`, not `i + 1`; stop when the sum passes the target |
| Combination Sum II | Combinations to a target, with repeats | Recurse with `i + 1`; sort and skip equal values at the same level |
| Permutations | Permutations | A `used` array, or swapping into place |
| Letter Combinations of a Phone Number | One from each group | Each digit is a level with its own letters |

## In practice

**One option from each group.** When every level has its own list of options, as with the letters behind each digit on a phone keypad, the start index isn't needed. The depth says which group you're choosing from:

```python
def pick_one_each(groups: list[list[str]]) -> list[str]:
    results, path = [], []

    def extend(g: int) -> None:
        if g == len(groups):
            results.append(" ".join(path))
            return
        for option in groups[g]:          # this level's own options
            path.append(option)
            extend(g + 1)
            path.pop()

    extend(0)
    return results

print(pick_one_each([["tea", "coffee"], ["cake", "toast", "fruit"]]))
# ['tea cake', 'tea toast', 'tea fruit', 'coffee cake', 'coffee toast', 'coffee fruit']
```

```typescript
function pickOneEach(groups: string[][]): string[] {
  const results: string[] = [], path: string[] = [];
  const extend = (g: number): void => {
    if (g === groups.length) { results.push(path.join(" ")); return; }
    for (const option of groups[g]) {      // this level's own options
      path.push(option);
      extend(g + 1);
      path.pop();
    }
  };
  extend(0);
  return results;
}
console.log(pickOneEach([["tea", "coffee"], ["cake", "toast", "fruit"]]));
// [ 'tea cake', 'tea toast', 'tea fruit', 'coffee cake', 'coffee toast', 'coffee fruit' ]
```

**Python's `itertools`** has all four shapes built in, and they are handy for checking your own answers on small inputs:

```python
from itertools import combinations, permutations, product

print(list(combinations([1, 2, 3, 4], 2)))   # [(1, 2), (1, 3), (1, 4), (2, 3), (2, 4), (3, 4)]
print(["".join(p) for p in permutations("xyz")])
print(list(product(["tea", "coffee"], ["cake", "toast", "fruit"])))
subsets = [list(c) for k in range(4) for c in combinations([1, 2, 3], k)]
```

`combinations_with_replacement` covers reuse. In an interview, say that they exist, but expect to write the recursion: the interviewer wants to see the decision tree, and target sums and pruning don't fit these functions anyway. TypeScript has no equivalent in its standard library.

## Pitfalls

- **Starting every level at index 0 for combinations.** Without a start index, `[1, 2]` and `[2, 1]` both appear: you've built permutations. Pass `i + 1` (or `i` with reuse) down.
- **Mixing up `i` and `i + 1`.** `extend(i + 1)` uses each item at most once; `extend(i)` allows reuse. Using `extend(start)` instead of `extend(i)` lets earlier items back in and produces repeats.
- **Skipping with `i > 0` instead of `i > start`.** That skips an equal value even when it goes **deeper** into the path, so answers like `[2, 2]` go missing. Only skip at the same level.
- **Skipping repeats without sorting first.** The check compares neighbours, so equal values must be next to each other.
- **Removing repeats with a set at the end.** It gives the right answer but builds every repeat first. With many copies of a value that is exponentially slower, and it can run out of time.

## Self-check

1. Why does a start index stop `[1, 3]` and `[3, 1]` from both appearing, while permutations need a `used` array instead?
2. In a target-sum search where each number may be used any number of times, what does the recursive call look like, and why does the search still end?
3. With sorted input `[1, 2, 2]` and a start index, why is the second 2 skipped as the first item of a subset, but allowed as the item right after the first 2?
4. How many permutations does `[1, 2, 3, 4, 5, 6]` have, and roughly how much work is it to list them?
5. In include-or-exclude form with repeated values, what must the exclude branch skip?

<details>
<summary>Answers</summary>

1. With a start index, items join the path only in increasing index order, so the group {1, 3} can only be built as `[1, 3]`. Permutations want both orders, so every position must be free to take any item; the `used` array only stops one item from appearing twice in the same ordering.
2. `extend(i, remaining - nums[i])`: the same index again, so the number may repeat, but never an earlier index. Every number is positive, so the remaining target drops with each pick and eventually reaches 0 or goes below it.
3. As a first item, the second 2 sits at the same level as the first 2, which was just tried there, so starting with it would rebuild the same subtree (`i > start` and equal values). Right after the first 2, the second 2 is the first option of a new, deeper level (`i == start`), so it's allowed; that's how `[2, 2]` and `[1, 2, 2]` are built.
4. 6! = 720 permutations. Each has 6 items to copy, so the work is about 6 × 720 ≈ 4,300 steps plus the tree's inner nodes: O(n · n!).
5. Every copy of the value it just excluded. Excluding only this copy lets the next copy be included, which repeats the subsets built in the include branch.

</details>

## Related

- [Backtracking](backtracking.md): the choose, explore, undo template, pruning, and how to estimate the cost.
- [Two pointers](../03-two-pointers/two-pointers.md): the same "sort, then skip equal neighbours" trick to avoid repeated triplets in 3Sum.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): why sorting first puts equal values side by side.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): O(2ⁿ) and O(n!), and which input sizes they allow.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): the recursion depth these searches use.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): every subset of n items as an integer from 0 to 2ⁿ − 1, listed with one loop.
- [Knapsack problems](../15-2d-dynamic-programming/knapsack-problems.md): counting the subsets with a given sum instead of listing them.

## References

- [itertools: combinations, permutations, product (Python docs)](https://docs.python.org/3/library/itertools.html#itertools.combinations): the built-in generators for each shape, with their exact counts and equivalent Python code.
- [Array.prototype.sort() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort): without a comparator, items are compared as strings.
- [Spread syntax (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax): `[...path]`, the shallow copy used to store each answer.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
