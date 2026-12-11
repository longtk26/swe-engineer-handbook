---
title: 1-D dynamic programming patterns
track: dsa
section: 14-1d-dynamic-programming
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# 1-D dynamic programming patterns

> **TL;DR:** Most DP problems whose state is one index fit a handful of shapes. **Take or skip:** `dp[i] = max(dp[i − 1], dp[i − 2] + v[i])`. **Splitting a prefix:** `dp[i]` adds up (or ORs) `dp[j]` over every valid last piece `s[j:i]`, with `dp[0] = 1`. **Unbounded knapsack:** `dp[a] = min(dp[a − c] + 1)` over every coin `c`. **0/1 knapsack on one array:** loop the sums **downwards** so each item is used once. **Longest increasing subsequence:** `dp[i]` ends at `i` (O(n²)), or keep the smallest tail of each length and binary search it (O(n log n)). **Palindromes:** expand around each of the 2n − 1 centres (O(n²) time, O(1) space). **Subarray products:** carry the largest and the smallest product ending here, because a negative number swaps them.

## Why it matters

Recognising the shape is most of the work: once you know a problem is "take or skip" or "0/1 knapsack", the state, the recurrence and the loop order follow. The wording that points to each shape:

| The problem says… | Shape | Typical problems |
|---|---|---|
| count the ways to reach step n, one or two at a time | Fibonacci-like: add the last two | Climbing Stairs |
| pick items, but not two neighbours | Take or skip | House Robber, House Robber II |
| cheapest way to reach the end, moving one or two | Take or skip with `min` | Min Cost Climbing Stairs |
| split a string into valid pieces: how many ways, or is it possible | Splitting a prefix | Decode Ways, Word Break |
| fewest items to reach an exact total, each item reusable | Unbounded knapsack | Coin Change |
| pick a subset that hits an exact total, each item once | 0/1 knapsack | Partition Equal Subset Sum |
| longest subsequence that keeps increasing | Ending at `i`, or smallest tails | Longest Increasing Subsequence |
| palindromic substrings: the longest, or how many | Expand around the centre | Longest Palindromic Substring, Palindromic Substrings |
| best product (or sum) of a subarray | Best ending here | Maximum Product Subarray |

Each shape uses the recipe from [Dynamic programming basics](dynamic-programming-basics.md): state, recurrence from the last choice, base cases, order, answer.

## How it works

### Take or skip

For each item, the last decision is either **skip it** or **take it**. Taking it rules out its neighbour, so

- **State:** `dp[i]` is the best total from the first `i` items.
- **Recurrence:** `dp[i] = max(dp[i − 1], dp[i − 2] + v[i − 1])`. Skip item `i − 1` and keep the best of the first `i − 1`, or take it and add the best of the first `i − 2`.
- **Base cases:** `dp[0] = 0` (no items), `dp[1] = v[0]`.
- **Answer:** `dp[n]`. The recurrence reads two values back, so two variables are enough.

With `v = [2, 7, 3, 1, 8, 4]`, the values of `dp[1]` to `dp[6]` are 2, 7, 7, 8, 15, 15: take 7 and 8.

When a taken item blocks the next `g` items instead of one, the "take" option reads further back: `dp[i − g − 1] + v[i − 1]`. Stairs problems are the same shape with `min` (the cheapest way to arrive) or `+` (the number of ways to arrive).

**Items in a circle.** If the first and last items are also neighbours, they can't both be taken. Split into two straight cases, solve each with the straight-line version, and take the better one: without the last item (`v[0..n−2]`), and without the first (`v[1..n−1]`). Every valid choice leaves out at least one of the two ends, so it is counted in one of the cases. One item alone is its own special case, since both slices are then empty.

### Splitting a prefix

Problems that cut a string into valid pieces look at the **last piece**:

- **State:** `dp[i]` is the number of ways to split the first `i` characters (or whether it can be split at all).
- **Recurrence:** for every valid last piece `s[j:i]`, add `dp[j]` (or, for "is it possible", OR them).
- **Base case:** `dp[0] = 1`: the empty prefix has exactly one split, the empty one.
- **Answer:** `dp[n]`.

Splitting `"sunflower"` into the words `sun`, `flow`, `flower`, `er` and `sunflow`:

| i | prefix ends with | valid last pieces | dp[i] |
|---|---|---|---|
| 0 | | | 1 |
| 3 | `sun` | `sun` (from 0) | 1 |
| 7 | `sunflow` | `flow` (from 3), `sunflow` (from 0) | 1 + 1 = 2 |
| 9 | `sunflower` | `flower` (from 3), `er` (from 7) | 1 + 2 = 3 |

Every other `dp[i]` is 0. The three splits are sun·flower, sun·flow·er and sunflow·er.

The "valid piece" test is what changes between problems:

- **Words from a list:** `s[j:i]` is in a set of the words. Only pieces up to the longest word's length can match, so check those `j` only: O(n · L) pieces for words of length at most L.
- **Digit codes 1 to 26:** only pieces of one or two characters exist, so `dp[i] = dp[i − 1]` (if the last digit isn't `0`) `+ dp[i − 2]` (if the last two digits form 10 to 26). A `0` can only end a two-digit piece, `10` or `20`; anywhere else it makes the count 0.

### Unbounded knapsack: the fewest items to reach a total

Items can be used any number of times, and the goal is an exact total:

- **State:** `dp[a]` is the fewest items whose sizes add up to exactly `a`.
- **Recurrence:** the last item used was one of the sizes `c ≤ a`, so `dp[a] = min(dp[a − c] + 1)` over all of them.
- **Base cases:** `dp[0] = 0`; an amount that can't be made stays at ∞ (any value larger than the largest possible answer works).
- **Answer:** `dp[total]`, or "impossible" if it's still ∞.

That is O(total × number of sizes) time and O(total) space. The fewest perfect squares that add up to 12: squares 1, 4 and 9 are the "coins", and `dp[12] = 3` (4 + 4 + 4). Greedy takes 9 first and ends with 9 + 1 + 1 + 1, four squares: the reason DP is needed.

For **counting** the ways to reach a total, the loop order matters: with the items in the outer loop, each combination is counted once (2 + 3 and 3 + 2 are the same); with the totals in the outer loop, each order is counted separately. Read the problem to see which it wants.

### 0/1 knapsack on one array: each item once

Now each item can be used at most once. "Can some subset of these numbers add up to exactly `t`?" is the classic case, and splitting a list into two equal halves is the same question with `t = total / 2` (an odd total can't be split).

The full table is two-dimensional, items by sums: `ok[i][t]` says whether some subset of the first `i` items reaches `t`. Each row reads only the row before it, so one array of sums is enough, **as long as the sums are updated from high to low**:

```
for x in items:
    for t from target down to x:
        ok[t] = ok[t] or ok[t − x]
```

![Adding one item of size 3 to an array of reachable sums that starts with only 0: looping upwards, sum 3 becomes reachable and then sum 6 reads it and becomes reachable too, using the item twice; looping downwards, 6 reads 3 before it changes and stays unreachable](diagrams/knapsack-loop-direction.drawio.svg)

The only difference between the two loops is the direction: going up, a cell can read a value this same item has just set, so the item counts again (right for unbounded knapsack); going down, every cell reads the values from before this item (right for 0/1).

The cost is O(n × target) time and O(target) space. That is called **pseudo-polynomial**: it depends on the size of the numbers, not just how many there are, so it's fast for sums in the thousands and hopeless for sums in the billions.

### Longest increasing subsequence

A subsequence keeps items in order but may skip some, so the state that works is "ending at `i`":

- **State:** `dp[i]` is the length of the longest strictly increasing subsequence that **ends with** `nums[i]`.
- **Recurrence:** `dp[i] = 1 + max(dp[j])` over all `j < i` with `nums[j] < nums[i]`, or 1 if there is none.
- **Answer:** the largest `dp[i]`, since the best one can end anywhere.

That is O(n²). The faster method keeps an array `tails`, where `tails[k]` is the **smallest last item** of any increasing subsequence of length `k + 1` found so far. A small tail is better, because more later items can extend it. `tails` is always sorted, so each new item `x` binary searches it:

- If `x` is bigger than every tail, it extends the longest subsequence: append it.
- Otherwise it replaces the first tail that is `≥ x` (the lower bound): a subsequence of that length can now end lower.

With `[5, 2, 8, 6, 3, 6, 9, 7]`:

| x | tails after it | what happened |
|---|---|---|
| 5 | 5 | start |
| 2 | 2 | 2 replaces 5: length 1 can end lower |
| 8 | 2, 8 | appended |
| 6 | 2, 6 | 6 replaces 8 |
| 3 | 2, 3 | 3 replaces 6 |
| 6 | 2, 3, 6 | appended |
| 9 | 2, 3, 6, 9 | appended |
| 7 | 2, 3, 6, 7 | 7 replaces 9 |

The answer is the length of `tails`, 4 (for example 2, 3, 6, 7). Each item costs one O(log n) search, so O(n log n). `tails` is not always a real subsequence of the input (here it happens to be); only its length is the answer. For "non-decreasing" (equal items allowed), replace the first tail that is **strictly greater** than `x` instead (upper bound).

This method is called **patience sorting**, after a card game where each card goes on the leftmost pile whose top card is not smaller; the number of piles is the answer.

### Palindromes: expand around the centre

Every palindrome has a centre: a character (odd length) or the gap between two characters (even length). A string of length n has 2n − 1 centres. From each one, move two pointers outwards while the characters match:

- Each successful step finds one more palindrome, so counting them is just counting the steps.
- The last match gives the longest palindrome around that centre; the longest over all centres is the answer.

That is O(n²) time in the worst case (a string of one repeated letter) and O(1) extra space. It's a DP idea in disguise: `s[i..j]` is a palindrome exactly when `s[i] = s[j]` and `s[i+1..j−1]` is one, and expanding walks that recurrence outwards without storing a table. The table version, `pal[i][j]`, takes O(n²) space for the same time. Manacher's algorithm finds every centre's longest palindrome in O(n), but it's rarely expected in an interview.

### The best ending here, with a minimum and a maximum

For the best **subarray**, the state is "ending at `i`": the best subarray ending at `i` either is `nums[i]` alone or extends the best one ending at `i − 1`. For sums that gives `best_here = max(x, best_here + x)`.

Products add a twist: a negative number turns the **smallest** product into the largest. So carry both, the largest and the smallest product of a subarray ending here, and compute both new values from the old pair before overwriting either:

`hi, lo = max(x, hi·x, lo·x), min(x, hi·x, lo·x)`

With `[2, −3, −2, 4, 0, −1]`:

| x | hi | lo | best so far |
|---|---|---|---|
| 2 | 2 | 2 | 2 |
| −3 | −3 | −6 | 2 |
| −2 | 12 | −2 | 12 |
| 4 | 48 | −8 | 48 |
| 0 | 0 | 0 | 48 |
| −1 | 0 | −1 | 48 |

At −2, the smallest product so far, −6, becomes the largest, 12. The answer is 48: 2 · −3 · −2 · 4. A zero resets both to 0, and the next item starts fresh because `x` alone is always an option.

## In practice

**Take or skip, where a taken item blocks the next `gap` items:**

```python
def best_with_gap(values: list[int], gap: int) -> int:
    dp = [0] * (len(values) + 1)                 # dp[i]: best from the first i items
    for i in range(1, len(values) + 1):
        take = values[i - 1] + dp[max(0, i - gap - 1)]
        dp[i] = max(dp[i - 1], take)              # skip it, or take it
    return dp[-1]

print(best_with_gap([5, 1, 6, 8, 2, 7], 1), best_with_gap([5, 1, 6, 8, 2, 7], 2))  # 20 13
```

```typescript
function bestWithGap(values: number[], gap: number): number {
  const dp = new Array<number>(values.length + 1).fill(0); // dp[i]: best from the first i items
  for (let i = 1; i <= values.length; i++) {
    const take = values[i - 1] + dp[Math.max(0, i - gap - 1)];
    dp[i] = Math.max(dp[i - 1], take);                     // skip it, or take it
  }
  return dp[values.length];
}

console.log(bestWithGap([5, 1, 6, 8, 2, 7], 1), bestWithGap([5, 1, 6, 8, 2, 7], 2)); // 20 13
```

With a gap of 1 the best is 5 + 8 + 7 = 20. With a gap of 2, the 8 and the 7 are too close to take both, and the best is 13: 5 + 8, or 6 + 7.

**Counting the ways to split a string into words:**

```python
def count_splits(s: str, words: list[str]) -> int:
    word_set = set(words)
    longest = max(map(len, words))
    dp = [1] + [0] * len(s)                       # dp[i]: ways to split s[:i]
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - longest), i):   # last piece s[j:i]
            if dp[j] and s[j:i] in word_set:
                dp[i] += dp[j]
    return dp[-1]

print(count_splits("sunflower", ["sun", "flow", "flower", "er", "sunflow"]))  # 3
```

```typescript
function countSplits(s: string, words: string[]): number {
  const wordSet = new Set(words);
  const longest = Math.max(...words.map((w) => w.length));
  const dp = new Array<number>(s.length + 1).fill(0);
  dp[0] = 1;                                              // dp[i]: ways to split s.slice(0, i)
  for (let i = 1; i <= s.length; i++)
    for (let j = Math.max(0, i - longest); j < i; j++)    // last piece s.slice(j, i)
      if (dp[j] > 0 && wordSet.has(s.slice(j, i))) dp[i] += dp[j];
  return dp[s.length];
}

console.log(countSplits("sunflower", ["sun", "flow", "flower", "er", "sunflow"])); // 3
```

For "can it be split at all", keep booleans and stop looking at `j` once `dp[i]` is true.

**Unbounded knapsack: the fewest perfect squares adding up to `n`:**

```python
def fewest_squares(n: int) -> int:
    squares = [k * k for k in range(1, int(n ** 0.5) + 1)]
    INF = n + 1                                   # more than any real answer (n ones)
    dp = [0] + [INF] * n                          # dp[a]: fewest squares adding up to a
    for a in range(1, n + 1):
        for sq in squares:
            if sq > a:
                break
            dp[a] = min(dp[a], dp[a - sq] + 1)    # the last square used was sq
    return dp[n]

print(fewest_squares(12), fewest_squares(13))  # 3 2
```

```typescript
function fewestSquares(n: number): number {
  const squares: number[] = [];
  for (let k = 1; k * k <= n; k++) squares.push(k * k);
  const dp = new Array<number>(n + 1).fill(n + 1);      // dp[a]: fewest squares adding up to a
  dp[0] = 0;
  for (let a = 1; a <= n; a++)
    for (const sq of squares) {
      if (sq > a) break;
      dp[a] = Math.min(dp[a], dp[a - sq] + 1);          // the last square used was sq
    }
  return dp[n];
}

console.log(fewestSquares(12), fewestSquares(13)); // 3 2
```

When some totals can't be made at all (coins of 4 and 6 never make 7), check for the "infinity" value at the end and return the problem's "impossible" answer.

**0/1 knapsack: can a subset reach `target`?** The inner loop runs downwards.

```python
def subset_sum(nums: list[int], target: int) -> bool:
    ok = [True] + [False] * target                # ok[t]: some subset so far sums to t
    for x in nums:
        for t in range(target, x - 1, -1):        # downwards: x is used at most once
            if ok[t - x]:
                ok[t] = True
    return ok[target]

print(subset_sum([5, 2, 8, 3], 10), subset_sum([5, 2, 8, 3], 4))  # True False
```

```typescript
function subsetSum(nums: number[], target: number): boolean {
  const ok = new Array<boolean>(target + 1).fill(false); // ok[t]: some subset so far sums to t
  ok[0] = true;
  for (const x of nums)
    for (let t = target; t >= x; t--)                    // downwards: x is used at most once
      if (ok[t - x]) ok[t] = true;
  return ok[target];
}

console.log(subsetSum([5, 2, 8, 3], 10), subsetSum([5, 2, 8, 3], 4)); // true false
```

In Python, a big integer can serve as the whole array of booleans: bit `t` is set when `t` is reachable, and `bits |= bits << x` adds item `x` to every reachable sum at once. Shifting reads only the old value, so each item is used once:

```python
def subset_sum_bits(nums: list[int], target: int) -> bool:
    bits = 1                                      # only sum 0 is reachable
    for x in nums:
        bits |= bits << x
    return bool(bits >> target & 1)

print(subset_sum_bits([5, 2, 8, 3], 10))  # True
```

```typescript
function subsetSumBits(nums: number[], target: number): boolean {
  let bits = 1n;                                         // a BigInt: only sum 0 is reachable
  for (const x of nums) bits |= bits << BigInt(x);
  return ((bits >> BigInt(target)) & 1n) === 1n;
}

console.log(subsetSumBits([5, 2, 8, 3], 10)); // true
```

**Longest increasing subsequence, both ways:**

```python
from bisect import bisect_left

def lis_quadratic(nums: list[int]) -> int:
    dp = [1] * len(nums)                          # dp[i]: longest ending with nums[i]
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp, default=0)

def lis_fast(nums: list[int]) -> int:
    tails = []                                    # tails[k]: smallest end of a length-(k+1) subsequence
    for x in nums:
        k = bisect_left(tails, x)                 # first tail >= x
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(tails)

nums = [5, 2, 8, 6, 3, 6, 9, 7]
print(lis_quadratic(nums), lis_fast(nums))  # 4 4
```

```typescript
function lisQuadratic(nums: number[]): number {
  const dp = new Array<number>(nums.length).fill(1);    // dp[i]: longest ending with nums[i]
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < i; j++)
      if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
  return nums.length === 0 ? 0 : Math.max(...dp);
}

function lisFast(nums: number[]): number {
  const tails: number[] = [];                           // tails[k]: smallest end of a length-(k+1) subsequence
  for (const x of nums) {
    let lo = 0, hi = tails.length;                      // first tail >= x
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;                                      // appends when lo === tails.length
  }
  return tails.length;
}

const nums = [5, 2, 8, 6, 3, 6, 9, 7];
console.log(lisQuadratic(nums), lisFast(nums)); // 4 4
```

The binary search is the lower bound from [Binary search](../06-binary-search/binary-search.md); `bisect_left` does the same in Python ([bisect docs](https://docs.python.org/3/library/bisect.html)).

**Palindromes: expand around every centre.** One helper serves both counting and finding the longest.

```python
def palindrome_stats(s: str) -> tuple[int, str]:
    count, best = 0, ""
    for centre in range(2 * len(s) - 1):
        lo, hi = centre // 2, (centre + 1) // 2  # same index (odd) or neighbours (even)
        while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
            count += 1                            # s[lo..hi] is one more palindrome
            lo, hi = lo - 1, hi + 1
        if hi - lo - 1 > len(best):               # the last match was s[lo+1..hi-1]
            best = s[lo + 1:hi]
    return count, best

print(palindrome_stats("cabbad"))  # (8, 'abba')
```

```typescript
function palindromeStats(s: string): [number, string] {
  let count = 0, best = "";
  for (let centre = 0; centre < 2 * s.length - 1; centre++) {
    let lo = centre >> 1, hi = (centre + 1) >> 1;       // same index (odd) or neighbours (even)
    while (lo >= 0 && hi < s.length && s[lo] === s[hi]) {
      count++;                                          // s[lo..hi] is one more palindrome
      lo--;
      hi++;
    }
    if (hi - lo - 1 > best.length) best = s.slice(lo + 1, hi); // the last match
  }
  return [count, best];
}

console.log(palindromeStats("cabbad")); // [ 8, 'abba' ]
```

The 8 palindromes in `"cabbad"` are its six letters, `"bb"` and `"abba"`.

**The best product ending here:**

```python
def best_product(nums: list[int]) -> int:
    hi = lo = best = nums[0]                      # largest and smallest product ending here
    for x in nums[1:]:
        hi, lo = max(x, hi * x, lo * x), min(x, hi * x, lo * x)   # both from the old pair
        best = max(best, hi)
    return best

print(best_product([2, -3, -2, 4, 0, -1]))  # 48
```

```typescript
function bestProduct(nums: number[]): number {
  let hi = nums[0], lo = nums[0], best = nums[0];      // largest and smallest product ending here
  for (const x of nums.slice(1)) {
    const a = hi * x, b = lo * x;                      // both from the old pair
    hi = Math.max(x, a, b);
    lo = Math.min(x, a, b);
    best = Math.max(best, hi);
  }
  return best;
}

console.log(bestProduct([2, -3, -2, 4, 0, -1])); // 48
```

## Pitfalls

- **Looping the sums upwards in a 0/1 knapsack.** With one array, an upward loop lets an item be used again and again. Each item used at most once means the inner loop runs downwards.
- **Starting a count at `dp[0] = 0`.** The empty prefix and the zero total each have one way, the empty one. With 0 there, every count stays 0.
- **Taking the circle's case wrong.** Solving the circle by running the straight-line version once and hoping the ends don't clash fails on `[10, 1, 1, 10]`, where the straight answer 20 takes both ends. Run it twice, once without each end, and handle a single item separately.
- **Zeros in a digit code.** `0` alone is not a valid piece, and neither is a two-digit piece starting with `0`. `"06"` has no decoding; `"10"` has one.
- **Returning `dp[n − 1]` for an "ending at `i`" state.** For the longest increasing subsequence or the best subarray, the answer is the best over all `i`.
- **Updating `hi` before computing `lo`.** In the product pattern, `hi = max(…)` followed by `lo = min(…, hi * x, …)` uses the new `hi`. Compute both from the old values first.
- **Reading `tails` as the subsequence.** It holds the smallest tail for each length, mixed from different subsequences. Only its length is meaningful; to rebuild the subsequence itself, store a parent index for each item.
- **Using `bisect_right` for a strictly increasing subsequence.** With duplicates, `[2, 2]` would count as length 2. Strictly increasing uses the lower bound, `bisect_left`.

## Self-check

1. Coins 1, 3 and 4 and a total of 6. What do the greedy approach and the DP give, and what does the DP recurrence look like?
2. Why does a 0/1 knapsack loop its sums downwards, and what goes wrong if it loops upwards?
3. In the circular take-or-skip, why do the two straight cases cover every valid choice?
4. After the items 4, 1, 3, 2, what is in `tails`? What happens when 5 comes next, and when 2 comes next instead?
5. Why does the product pattern keep the smallest product, when the question asks for the largest?
6. How many centres does a string of length 5 have, and why do even-length palindromes need their own?

<details>
<summary>Answers</summary>

1. Greedy takes 4, then 1 and 1: three coins. DP finds 3 + 3, two coins. `dp[a] = min(dp[a − 1], dp[a − 3], dp[a − 4]) + 1` over the coins that fit, with `dp[0] = 0`: `dp[6] = dp[3] + 1 = 2`.
2. With one array, cell `t` reads cell `t − x`. Going downwards, `t − x` hasn't been updated for item `x` yet, so it holds the sums reachable without `x`, and `x` is added at most once. Going upwards, `t − x` may already include `x`, so `x` gets added again: that's the unbounded version.
3. A valid choice can't take both the first and the last item, so it leaves out at least one of them. If it leaves out the last, it is a valid choice in `v[0..n−2]`; if it leaves out the first, it is one in `v[1..n−1]`. And every choice valid in either straight case is valid in the circle.
4. 4 → `[4]`; 1 replaces 4 → `[1]`; 3 → `[1, 3]`; 2 replaces 3 → `[1, 2]`. A 5 is bigger than every tail, so it is appended: `[1, 2, 5]`, length 3. A 2 equals a tail: the lower bound finds it and replaces it with itself, so `tails` stays `[1, 2]`, because 1, 2, 2 isn't strictly increasing.
5. A negative number flips the order: the most negative product times a negative number becomes the largest. Without the smallest, the answer for `[−2, 3, −4]` (24) would be missed.
6. 2 · 5 − 1 = 9: five characters and four gaps between neighbours. A palindrome like `"abba"` has its centre between the two `b`s, which no single character can be, so expanding only from characters never finds it.

</details>

## Related

- [Dynamic programming basics](dynamic-programming-basics.md): the recipe (state, recurrence, base cases, order, answer), top-down and bottom-up, and saving space.
- [Binary search](../06-binary-search/binary-search.md): the lower bound behind the O(n log n) longest increasing subsequence.
- [Two pointers](../03-two-pointers/two-pointers.md): expanding around a centre is two pointers moving outwards.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the word set that makes each "is this piece a word?" check O(1) on average.
- [Prefix sums and products](../02-arrays-and-hashing/prefix-sums-and-products.md): products from both ends, another way to the best subarray product.
- [Backtracking](../11-backtracking/backtracking.md): subsets and cutting a string into pieces when every answer is needed, not just a count.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): why "biggest coin first" fails where the knapsack DP works.
- [Kadane's algorithm](../16-greedy/kadanes-algorithm.md): the best subarray sum, the "best ending here" idea kept in one variable.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): shifts, masks and BigInt behind the bitset subset sum.
- [Grid and two-sequence DP](../15-2d-dynamic-programming/grid-and-two-sequence-dp.md): the same recipe with two indices, over a grid or two strings.
- [Knapsack problems](../15-2d-dynamic-programming/knapsack-problems.md): the full items-by-capacity table behind the one-array knapsacks, and counting ways.
- [Interval and state-machine DP](../15-2d-dynamic-programming/interval-and-state-machine-dp.md): tables over ranges, and an extra index for a state such as holding a share.

## References

- [MIT 6.006 Lecture 16: Dynamic Programming, Part 2: LCS, LIS, Coins](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-16-dynamic-programming-part-2-lcs-lis-coins/): the longest increasing subsequence as a DP over suffixes, and a coin game.
- [MIT 6.006 Lecture 18: Dynamic Programming, Part 4: Rods, Subset Sum, Pseudopolynomial](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-18-dynamic-programming-part-4-rods-subset-sum-pseudopolynomial/): subset sum, and why O(n × target) is called pseudo-polynomial.
- [Jeff Erickson, *Algorithms*, Chapter 3: Dynamic Programming](https://jeffe.cs.illinois.edu/teaching/algorithms/book/03-dynprog.pdf): text segmentation (splitting a string into words) and the longest increasing subsequence, worked step by step.
- [bisect: Array bisection algorithm (Python docs)](https://docs.python.org/3/library/bisect.html): `bisect_left` and `bisect_right`, the lower and upper bounds used for the tails array.
