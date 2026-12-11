---
title: Binary search
track: dsa
section: 06-binary-search
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Binary search

> **TL;DR:** Binary search finds a value in a sorted range by looking at the middle item and throwing away the half that can't hold the answer. Each look halves the range, so it takes O(log n) steps: about 20 for a million items. The code is short but easy to get wrong by one, so pick one form of the loop, know what is true of `lo` and `hi` at every step (the **invariant**), and stick to it. The same loop finds the first item that is at least x (**lower bound**), and it still works on a sorted array that has been rotated or a matrix that reads as one sorted list.

## Why it matters

Scanning n items to find one is O(n). When the data is sorted, binary search does it in O(log n), and that gap is huge: a billion items need about 30 looks instead of a billion. It is behind database indexes, `git bisect`, finding where to insert into a sorted list, and many interview problems that don't look like search at first. Interviewers like it because everyone knows the idea, but few people write it without an off-by-one bug or an endless loop. A clear invariant is what they're listening for.

## How it works

### The loop and its invariant

Keep two indexes, `lo` and `hi`, around the part of the array where the target can still be. Look at the middle, `mid`, and compare:

1. `nums[mid] == target`: found.
2. `nums[mid] < target`: the target can only be to the right, because everything at or left of `mid` is smaller. Set `lo = mid + 1`.
3. `nums[mid] > target`: the target can only be to the left. Set `hi = mid - 1`.
4. When `lo > hi`, the range is empty, so the target isn't there.

![A sorted array 3, 7, 9, 14, 18, 25, 31, 40, 47, 52 searched for 31: step 1 looks at 18 and drops the left half, step 2 looks at 40 and drops the right part, step 3 looks at 25 and moves lo past it, step 4 finds 31 at index 6](diagrams/binary-search-steps.drawio.svg)

Each step drops at least half of what is left, so 10 items need at most 4 looks.

The **invariant** is the sentence that stays true on every pass of the loop. Here it is: *if the target is in the array, it is somewhere in `nums[lo..hi]`, both ends included*. Every update keeps it true, because it only drops items that can't be the target. The loop ends when the range is empty or the target is found, so the answer is right in both cases. When you're unsure whether to write `mid` or `mid + 1`, or `<` or `<=`, go back to the invariant and check that the update keeps it.

**Why O(log n).** After k steps at most n / 2ᵏ items are left. The loop stops when that drops below 1, so k is about log₂ n. The extra space is O(1) for the loop (a recursive version uses O(log n) stack).

**The middle index.** `mid = lo + (hi - lo) // 2` always lies between `lo` and `hi`. In languages with fixed-size integers, `(lo + hi) / 2` can overflow when both are large; this bug sat in the Java standard library for years. Python's integers don't overflow. JavaScript numbers are exact up to 2⁵³, so `Math.floor((lo + hi) / 2)` is safe for any array index, but `(lo + hi) >> 1` turns its operand into a 32-bit integer and breaks above about 2³¹. In TypeScript, `/` gives a decimal, so always round down with `Math.floor`.

### Two forms of the loop

| | Closed range | Half-open range |
|---|---|---|
| The range | `nums[lo..hi]`, both ends included | `nums[lo..hi)`, `hi` not included |
| Start | `lo = 0, hi = n - 1` | `lo = 0, hi = n` |
| Loop | `while lo <= hi` | `while lo < hi` |
| Move right | `lo = mid + 1` | `lo = mid + 1` |
| Move left | `hi = mid - 1` | `hi = mid` |
| Use it for | "is x here, and where?" | "where is the first item that…?" (a boundary) |

Mixing the two is the usual source of bugs: a half-open `hi = n` with `while lo <= hi` reads past the end, and a closed range with `hi = mid` can loop forever.

### Lower and upper bound

Often you need a position, not a yes or no: where would x go, how many copies of x are there, what is the largest value at or below x. Two boundaries answer all of these:

- **Lower bound:** the first index `i` with `nums[i] >= x`. It is where x would be inserted to keep the array sorted, before any copies of x. It is `n` when every item is smaller.
- **Upper bound:** the first index `i` with `nums[i] > x`, which is just after the last copy of x.

In `[1, 3, 3, 3, 8]` with x = 3, the lower bound is 1 and the upper bound is 4. So:

- x is present when `lower < n and nums[lower] == x`.
- The number of copies of x is `upper - lower` = 3.
- The largest item **at or below** x is at `upper - 1`, if that is at least 0. This is the lookup "the latest version at or before time t" on a list of timestamps.
- The smallest item **at or above** x is at `lower`, if that is below n.

Both use the half-open loop. The invariant is: everything left of `lo` is too small, and everything from `hi` on is big enough. The only difference is `<` versus `<=` in the test. Python has both built in, `bisect.bisect_left` and `bisect.bisect_right`. TypeScript has no binary search in its standard library, so you write it.

### Rotated sorted arrays

A **rotated** sorted array is a sorted array cut at some point and the two parts swapped: `[13, 17, 22, 28, 35, 2, 6, 9]`. It is two sorted runs, and the drop between them is where the minimum sits. The whole array isn't sorted, but binary search still works, because **one side of `mid` is always fully sorted**.

![Two rotated arrays: in the first, the middle value 28 is bigger than the right end 9, so the minimum is to the right of mid; in the second, 8 is at most 27, so mid to hi is sorted and the minimum is at or left of mid](diagrams/rotated-array-minimum.drawio.svg)

Comparing the middle with the right end tells you which side the drop is on, so half the range is dropped every time.

- **Finding the minimum:** compare `nums[mid]` with `nums[hi]`. If `nums[mid] > nums[hi]`, the drop is to the right of `mid`, so `lo = mid + 1`. Otherwise `mid..hi` is sorted, the minimum is `mid` or to its left, so `hi = mid` (not `mid - 1`, because `mid` itself may be the minimum). Stop when `lo == hi`.
- **Finding a target:** work out which half is sorted (`nums[lo] <= nums[mid]` means the left half is). If the target lies within that sorted half's first and last values, search there; otherwise search the other half.

This needs the values to be distinct. With duplicates, `nums[mid] == nums[hi]` doesn't say which side the drop is on, and the worst case becomes O(n).

### A sorted matrix

When every row is sorted and each row starts after the previous row ends, reading the rows one after another gives one sorted list of `m × n` items. Binary search over the positions `0` to `m·n − 1` and turn a position `k` into a cell with `row = k // n` and `col = k % n` (n is the number of columns). That is O(log(m·n)) with no copying.

A weaker kind of matrix has sorted rows and sorted columns, but a row may start before the previous one ends. Then the flattening trick is wrong. Start at the top-right corner instead: if the value is too big move left, if too small move down. That is O(m + n), the [two pointers](../03-two-pointers/two-pointers.md) idea on a grid.

## In practice

**Exact match, closed range.** Return the index of `target`, or −1:

```python
def binary_search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1          # target, if present, is in nums[lo..hi]
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1                # nums[..mid] are all too small
        else:
            hi = mid - 1                # nums[mid..] are all too big
    return -1

print(binary_search([3, 7, 9, 14, 18, 25, 31, 40, 47, 52], 31))  # 6
print(binary_search([3, 7, 9], 8))                                # -1
```

```typescript
function binarySearch(nums: number[], target: number): number {
  let lo = 0, hi = nums.length - 1;     // target, if present, is in nums[lo..hi]
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
console.log(binarySearch([3, 7, 9, 14, 18, 25, 31, 40, 47, 52], 31)); // 6
console.log(binarySearch([3, 7, 9], 8));                              // -1
```

**Lower and upper bound, half-open range: count the copies of x.** The same function gives both bounds; `strict` switches the test from `>=` to `>`:

```python
from bisect import bisect_left, bisect_right

def first_index(nums: list[int], x: int, strict: bool = False) -> int:
    """First i with nums[i] >= x (or > x when strict); len(nums) if there is none."""
    lo, hi = 0, len(nums)               # nums[:lo] fail the test, nums[hi:] pass it
    while lo < hi:
        mid = lo + (hi - lo) // 2
        passes = nums[mid] > x if strict else nums[mid] >= x
        if passes:
            hi = mid                    # mid may be the first one that passes
        else:
            lo = mid + 1
    return lo

nums = [1, 3, 3, 3, 8]
print(first_index(nums, 3), first_index(nums, 3, strict=True))  # 1 4
print(first_index(nums, 3, strict=True) - first_index(nums, 3)) # 3 copies
print(bisect_left(nums, 3), bisect_right(nums, 3))              # 1 4, built in
```

```typescript
function firstIndex(nums: number[], x: number, strict = false): number {
  let lo = 0, hi = nums.length;         // nums[0..lo) fail the test, nums[hi..) pass it
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const passes = strict ? nums[mid] > x : nums[mid] >= x;
    if (passes) hi = mid;               // mid may be the first one that passes
    else lo = mid + 1;
  }
  return lo;
}
const nums = [1, 3, 3, 3, 8];
console.log(firstIndex(nums, 3), firstIndex(nums, 3, true)); // 1 4
console.log(firstIndex(nums, 3, true) - firstIndex(nums, 3)); // 3 copies
```

**Closest value in a sorted array.** The lower bound lands next to the answer: the closest value is either at the lower bound or just before it.

```python
from bisect import bisect_left

def closest(nums: list[int], x: int) -> int:
    i = bisect_left(nums, x)
    candidates = [nums[j] for j in (i - 1, i) if 0 <= j < len(nums)]
    return min(candidates, key=lambda v: (abs(v - x), v))   # on a tie, the smaller value

print(closest([2, 9, 15, 30], 12))  # 9
print(closest([2, 9, 15, 30], 40))  # 30
```

```typescript
function closest(nums: number[], x: number): number {
  let lo = 0, hi = nums.length;         // lower bound of x
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] >= x) hi = mid; else lo = mid + 1;
  }
  const candidates = [lo - 1, lo].filter((j) => j >= 0 && j < nums.length).map((j) => nums[j]);
  return candidates.reduce((best, v) =>
    Math.abs(v - x) < Math.abs(best - x) || (Math.abs(v - x) === Math.abs(best - x) && v < best) ? v : best);
}
console.log(closest([2, 9, 15, 30], 12)); // 9
console.log(closest([2, 9, 15, 30], 40)); // 30
```

## Pitfalls

- **Mixing the closed and half-open forms.** `hi = len(nums)` with `while lo <= hi` reads one past the end; `hi = mid` with `while lo <= hi` can loop forever when `lo == hi`. Pick a form from the table and keep all four lines consistent.
- **An endless loop from `lo = mid`.** `mid` rounds down, so when `hi = lo + 1`, `mid` equals `lo`, and `lo = mid` changes nothing. If an update must be `lo = mid`, round `mid` up instead: `lo + (hi - lo + 1) // 2`.
- **Forgetting to round in TypeScript.** `(lo + hi) / 2` is `2.5` for 2 and 3, and `nums[2.5]` is `undefined`. Use `Math.floor`. Avoid `>> 1` when values can pass 2³¹.
- **Searching unsorted data.** Binary search on an unsorted array gives wrong answers without any error. Sort first (O(n log n)), or use a hash set when you only need "is x here?".
- **`hi = mid - 1` when finding the rotated minimum.** `nums[mid] <= nums[hi]` means `mid` could be the minimum itself, so it must stay in the range: `hi = mid`.
- **Flattening a matrix whose rows overlap.** The `k // n, k % n` trick only works when each row starts after the previous row ends.

## Self-check

1. State the invariant of the closed-range loop. Why does `lo = mid + 1` keep it true when `nums[mid] < target`?
2. In `[2, 4, 4, 4, 7, 9]`, what are the lower and upper bounds of 4, of 5 and of 10?
3. A list of timestamps is sorted. How do you find the latest timestamp at or before t, and what does it mean when the index is −1?
4. In a rotated sorted array, why compare `nums[mid]` with `nums[hi]` and not with `nums[lo]` when looking for the minimum?
5. A matrix has 3 rows and 4 columns and reads as one sorted list. Which cell holds position 9?

<details>
<summary>Answers</summary>

1. If the target is in the array, it is in `nums[lo..hi]`. When `nums[mid] < target`, every item at or left of `mid` is at most `nums[mid]` (the array is sorted), so none of them is the target. Dropping them keeps the target, if present, inside the new range.
2. 4: lower 1, upper 4 (three copies). 5: lower 4, upper 4 (no copies; 5 would go at index 4). 10: lower 6, upper 6, which is the length: every item is smaller.
3. Take the upper bound of t (first timestamp greater than t) and step back one: index `upper - 1`. If that is −1, every timestamp is after t, so nothing existed yet at time t.
4. Because the test against `nums[hi]` always decides. `nums[mid] > nums[hi]` can only happen when the drop is to the right of `mid`; otherwise `mid..hi` is sorted and the minimum is at `mid` or to its left. The test against `nums[lo]` doesn't decide: `nums[lo] <= nums[mid]` holds in `[1, 2, 3, 4, 5]`, where the minimum is at `lo`, and in `[3, 4, 5, 1, 2]`, where it is right of `mid`.
5. Row `9 // 4 = 2`, column `9 % 4 = 1`: the cell at row 2, column 1.

</details>

## Related

- [Binary search on the answer](binary-search-on-the-answer.md): the same loop over possible answers, with a yes/no check instead of a comparison.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): what O(log n) means and how it compares to O(n).
- [Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md): lookup by index in O(1), which binary search relies on.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): O(1) membership when you don't need order, ranges or "closest".
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): sorting first so that binary search can be used.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `bisect` in Python and what TypeScript lacks.
- [Two pointers](../03-two-pointers/two-pointers.md): the other common way to use sorted order, and the O(m + n) search in a matrix with sorted rows and columns.
- [Tries](../09-tries/tries.md): prefix lookups in O(L), compared with binary search on a sorted list of words.
- [Binary search trees](../08-trees/binary-search-trees.md): the same halving idea kept in a structure that also allows fast inserts.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): the lower bound inside the O(n log n) longest increasing subsequence.
- [Interval problems](../17-intervals/interval-problems.md): finding where a new interval goes in a sorted list of intervals.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): why >> turns a number into a signed 32-bit integer in JavaScript.
- [Knapsack problems](../15-2d-dynamic-programming/knapsack-problems.md): meet in the middle, matching two halves' subset sums when the capacity is too large for a table.
- [Matrix techniques](../18-math-and-geometry/matrix-techniques.md): index maps for moving cells of a matrix.

## References

- [bisect: array bisection algorithm (Python docs)](https://docs.python.org/3/library/bisect.html): `bisect_left`, `bisect_right` and `insort`, with recipes for "find the largest value at or below x".
- [std::lower_bound (cppreference)](https://en.cppreference.com/w/cpp/algorithm/lower_bound): the precise definition of the lower bound and its cost.
- [Extra, Extra - Read All About It: Nearly All Binary Searches and Mergesorts are Broken (Google Research)](https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/): Joshua Bloch on the `(low + high) / 2` overflow bug in the Java library.
- [Right shift `>>` (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Right_shift): why `>>` turns its operand into a 32-bit integer.
