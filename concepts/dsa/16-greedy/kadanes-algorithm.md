---
title: Kadane's algorithm
track: dsa
section: 16-greedy
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Kadane's algorithm

> **TL;DR:** Kadane's algorithm finds the largest sum of a subarray (a run of items next to each other) in one pass. It keeps two numbers: `run`, the best sum of a subarray that **ends at the current item**, and `best`, the largest `run` seen so far. For each item `x`, `run = max(x, run + x)`: if the run so far is negative, it can only drag `x` down, so drop it and start again at `x`. Then `best = max(best, run)`. O(n) time, O(1) space. It is DP with the state "ending at `i`" squeezed into one variable, and greedy in the way it drops a negative run for good.

## Why it matters

"Find the subarray with the largest sum" has n(n + 1) / 2 subarrays to check. Summing each one is O(n³); keeping a running sum per start is O(n²), which is too slow for 10⁵ items. Kadane's algorithm does it in O(n) with two variables, and the same idea solves a family of problems:

- The largest sum, smallest sum, or largest sum on a circular list.
- The best profit from one buy and one sell, which is the largest sum of the day-to-day price changes.
- The largest product, with a small change: carry both the largest and the smallest product.
- The largest sum of a rectangle in a grid: fix a top and a bottom row, add up each column between them, and run Kadane's algorithm on those sums.

## How it works

### The rule

Look at the best subarray that ends exactly at index `i`. Either it is `nums[i]` alone, or it is `nums[i]` added to some subarray ending at `i − 1`, and then that subarray had better be the best one ending at `i − 1`. So:

`run(i) = max(nums[i], run(i − 1) + nums[i])`

The best subarray overall ends somewhere, so the answer is the largest `run(i)` over all `i`. Each `run(i)` reads only `run(i − 1)`, so one variable is enough.

![Kadane's algorithm on 4, −6, 3, −1, 5, −9, 2: the running sum goes 4, −2, then restarts at 3, goes 2, 7 (a new best), −2, then restarts at 2; the best stays 7](diagrams/kadane-running-sum.drawio.svg)

The run restarts (orange) right after it has gone negative: at the 3, because −2 + 3 is less than 3 alone, and at the final 2. The best, 7, is the run `3, −1, 5`, and it stays the answer even though the run drops later.

The same steps as a table, with `nums = [4, −6, 3, −1, 5, −9, 2]`:

| i | x | run + x | x alone | run | best |
|---|---|---|---|---|---|
| 0 | 4 | | 4 | 4 | 4 |
| 1 | −6 | −2 | −6 | −2 | 4 |
| 2 | 3 | 1 | 3 | 3 (restart) | 4 |
| 3 | −1 | 2 | −1 | 2 | 4 |
| 4 | 5 | 7 | 5 | 7 | **7** |
| 5 | −9 | −2 | −9 | −2 | 7 |
| 6 | 2 | 0 | 2 | 2 (restart) | 7 |

### Two ways to see it

**As dynamic programming.** The state is "the best sum of a subarray ending at `i`", the recurrence is the `max` above, the base case is `run(0) = nums[0]`, and the answer is the best over all `i`. This is the "ending at `i`" state from [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md#choosing-the-state-first-i-items-or-ending-at-i), with the table reduced to one number because each entry reads only the one before it.

**As a greedy rule.** `max(x, run + x)` picks `x` alone exactly when `run < 0`. So the rule is: keep extending the current run, and the moment its sum is negative, throw it away and start fresh at the next item. Why that is safe: `run` is the **best** sum of any subarray ending at `i − 1`, so when it is negative, every subarray ending at `i − 1` is negative. A subarray that starts before `i` and goes on past it is one of those plus the part from `i` on, so cutting off the front part always gives a bigger sum. The best subarray from here on starts at `i` or later, and the items before `i` never matter again.

### The prefix-sum view

With prefix sums `P[0] = 0` and `P[k] = nums[0] + … + nums[k − 1]`, the sum of `nums[i..j]` is `P[j + 1] − P[i]`. The largest subarray sum is the largest `P[j + 1] − P[i]` with `i ≤ j`: for each end, subtract the smallest prefix seen before it. That is "buy at the lowest price so far, sell today", and it gives the same answer as Kadane's rule ([Prefix sums and products](../02-arrays-and-hashing/prefix-sums-and-products.md)).

### Empty or not

Problems differ on whether the subarray may be empty:

| The subarray… | Start with | All-negative input `[−5, −2, −8]` gives |
|---|---|---|
| must hold at least one item | `best = run = nums[0]` | −2, the largest single item |
| may be empty (sum 0) | `best = run = 0` | 0, the empty subarray |

Both versions are called Kadane's algorithm. They give the same answer whenever at least one item is positive, and differ only on input where every item is zero or negative.

### Getting the subarray back

To return where the best subarray starts and ends, remember where the current run started (set it on every restart) and copy it, with the current index, whenever `best` improves.

### Variants

| Variant | Change |
|---|---|
| Smallest sum | swap `max` for `min` everywhere |
| Circular list (a subarray may wrap past the end) | the answer is the larger of the normal best and `total − smallest sum`: a wrapping subarray is everything except a run in the middle. If every item is negative, the second option means taking nothing, so return the normal best |
| Largest product | carry the largest and the smallest product ending here, since a negative number swaps them ([1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md#the-best-ending-here-with-a-minimum-and-a-maximum)) |
| Best single buy and sell | run Kadane's algorithm on the daily changes `prices[i] − prices[i − 1]`, with the empty version (doing nothing earns 0) |
| Largest rectangle in a grid | for every pair of rows, sum the columns between them and run Kadane's algorithm on those sums: O(rows² × cols) |

### What it costs

One pass with O(1) work per item: O(n) time and O(1) space. Recovering the indexes adds two more variables. The circular variant runs the largest-sum and smallest-sum scans together, still in one pass.

## In practice

**The best sum and where it is.** The run restarts when it has gone negative; `best_lo` and `best_hi` are copied only when the best improves.

```python
def best_run(nums: list[int]) -> tuple[int, int, int]:
    best, best_lo, best_hi = nums[0], 0, 0
    run, lo = nums[0], 0                     # best sum ending here, and where it starts
    for i in range(1, len(nums)):
        if run < 0:
            run, lo = nums[i], i             # a negative run only hurts: start again here
        else:
            run += nums[i]
        if run > best:
            best, best_lo, best_hi = run, lo, i
    return best, best_lo, best_hi

print(best_run([4, -6, 3, -1, 5, -9, 2]))  # (7, 2, 4): 3 + (-1) + 5
print(best_run([-5, -2, -8]))              # (-2, 1, 1)
```

```typescript
function bestRun(nums: number[]): [number, number, number] {
  let best = nums[0], bestLo = 0, bestHi = 0;
  let run = nums[0], lo = 0;                 // best sum ending here, and where it starts
  for (let i = 1; i < nums.length; i++) {
    if (run < 0) { run = nums[i]; lo = i; }  // a negative run only hurts: start again here
    else run += nums[i];
    if (run > best) { best = run; bestLo = lo; bestHi = i; }
  }
  return [best, bestLo, bestHi];
}
console.log(bestRun([4, -6, 3, -1, 5, -9, 2])); // [ 7, 2, 4 ]
console.log(bestRun([-5, -2, -8]));             // [ -2, 1, 1 ]
```

**On a circular list.** Run the largest-sum and smallest-sum versions side by side. A subarray that wraps around the end is the whole list minus a run in the middle, so its best sum is `total − smallest`.

```python
def best_circular(nums: list[int]) -> int:
    hi = lo = run_hi = run_lo = nums[0]
    for x in nums[1:]:
        run_hi = max(x, run_hi + x)          # Kadane for the largest sum
        run_lo = min(x, run_lo + x)          # and, mirrored, for the smallest
        hi, lo = max(hi, run_hi), min(lo, run_lo)
    if hi < 0:
        return hi                            # all negative: the wrap would be empty
    return max(hi, sum(nums) - lo)           # wrapping = everything except the smallest run

print(best_circular([5, -3, 5]))    # 10: the last 5, then round to the first 5
print(best_circular([-4, -1, -6]))  # -1
```

```typescript
function bestCircular(nums: number[]): number {
  let hi = nums[0], lo = nums[0], runHi = nums[0], runLo = nums[0], total = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    runHi = Math.max(x, runHi + x);          // Kadane for the largest sum
    runLo = Math.min(x, runLo + x);          // and, mirrored, for the smallest
    hi = Math.max(hi, runHi);
    lo = Math.min(lo, runLo);
    total += x;
  }
  if (hi < 0) return hi;                     // all negative: the wrap would be empty
  return Math.max(hi, total - lo);           // wrapping = everything except the smallest run
}
console.log(bestCircular([5, -3, 5]));   // 10
console.log(bestCircular([-4, -1, -6])); // -1
```

Without the `hi < 0` check, `[−4, −1, −6]` would return `total − lo = −11 − (−11) = 0`: the "wrapping" subarray that leaves out the whole list, which is empty.

## Pitfalls

- **Starting `best` at 0 when the subarray can't be empty.** On `[−5, −2, −8]` the answer is −2, but `best = 0` never gets replaced and returns 0. Start from `nums[0]`, or from negative infinity.
- **Mixing up the order of the two updates.** Compute the new `run` first, then compare it with `best`. Comparing first leaves `best` one item behind and misses a best subarray that ends at the last item.
- **Confusing a subarray with a subsequence.** A subsequence may skip items, so its best sum is simply the sum of all positive items (or the largest item if none is positive). Kadane's algorithm is for runs of items next to each other.
- **Forgetting the all-negative case on a circular list.** `total − smallest` is 0 there, which stands for the empty subarray. Return the normal best when it is negative.

## Self-check

1. Trace `[−3, 4, −1, 2, −6, 5]`. What are `run` and `best` after each item, and what is the answer?
2. Why does `max(x, run + x)` choose `x` alone exactly when `run` is negative?
3. How does "best profit from one buy and one sell" become a maximum subarray problem?
4. What does the circular version return for `[5, −3, 5]`, and which items make up that sum?
5. What is the largest sum of a subsequence (items may be skipped) of `[3, −2, 4, −1]`, and why don't you need Kadane's algorithm for it?

<details>
<summary>Answers</summary>

1. `run`: −3, 4, 3, 5, −1, 5; `best`: −3, 4, 4, 5, 5, 5. At 4 and at the last 5 the run restarts, because the run before was negative. The answer is 5, reached twice: by `4, −1, 2` and by the last `5` alone.
2. `run + x < x` exactly when `run < 0`. A negative run lowers anything added to it, so `x` alone is bigger; a run of zero or more is worth keeping.
3. Selling on day j after buying on day i earns `prices[j] − prices[i]`, which is the sum of the daily changes from day i + 1 to day j. So the best profit is the largest sum of a run of daily changes, with 0 if every run loses money (don't trade).
4. 10: the last 5 followed, round the end, by the first 5. The total is 7, the smallest run is the −3 in the middle, and 7 − (−3) = 10, more than the 7 of the whole list without wrapping.
5. 7: take 3 and 4 and skip both negatives. A subsequence can skip any item, so there is no "run" to keep or drop: just add every positive item.

</details>

## Related

- [Greedy algorithms](greedy-algorithms.md): the "drop a negative running total" rule, which the loop of fuel stops uses too, and how to argue a greedy rule is safe.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): the "ending at `i`" state that Kadane's algorithm squeezes into one variable.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): the largest product of a subarray, which carries a minimum and a maximum.
- [Prefix sums and products](../02-arrays-and-hashing/prefix-sums-and-products.md): the same answer as the largest prefix minus the smallest prefix before it.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why O(n²) over all subarrays is too slow for 10⁵ items.

## References

- [Two Kadane Algorithms for the Maximum Sum Subarray Problem (J. B. Kadane, *Algorithms*, 2023)](https://www.mdpi.com/1999-4893/16/11/519): Kadane's own account of the linear algorithm and the version usually given in its name, and how they differ on input with no positive items.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
