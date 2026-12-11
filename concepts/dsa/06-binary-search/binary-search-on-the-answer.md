---
title: Binary search on the answer
track: dsa
section: 06-binary-search
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Binary search on the answer

> **TL;DR:** When a problem asks for the smallest (or largest) value that works, and checking one value is easy, binary search over the possible values instead of over an array. It works when the yes/no answer is **monotonic**: once a value works, every bigger value works too, so the answers read no, no, …, yes, yes and flip exactly once. The cost is O(log R) checks, where R is the size of the range of possible answers, times the cost of one check. The same idea finds a **split point**, such as the cut that divides two sorted arrays into a lower and an upper half.

## Why it matters

Many medium and hard problems ask for an optimum: the slowest speed that still finishes in time, the smallest capacity that ships everything, the largest distance that still fits k items. Computing the optimum directly is often hard, but checking whether one value is good enough is a simple greedy pass. Binary search turns the easy check into the hard answer: a range of a billion candidates needs only about 30 checks. Interviewers use these problems because nothing in the wording says "search" or "sorted", so they test whether you can spot the pattern.

## How it works

### A yes/no question that flips once

Write a function `ok(x)` that answers "does the value x work?". If `ok` is monotonic, the candidates split into a run of no's followed by a run of yes's, and the answer to "smallest x that works" is the boundary between them. Binary search finds that boundary the same way it finds a lower bound in a sorted array: look at the middle candidate; if it works, the answer is there or to its left; if not, it's to the right.

![Shipping weights 4, 8, 3, 6, 5 in order within 3 days: capacities 8, 9 and 10 need 5, 4 and 4 days and fail, 11 needs 3 days and is the first that works, and every bigger capacity works too; binary search from 8 to 26 checks 17, 12, 10 and 11](diagrams/search-on-the-answer.drawio.svg)

Bigger capacity never needs more days, so the answers flip from no to yes once, and four checks find the first yes among 19 candidates.

### The steps

1. **Name the answer.** What value is the problem asking for? A speed, a capacity, a distance, a time.
2. **Set the bounds.** `lo` is the smallest value that could possibly be the answer, `hi` a value that surely works. In the diagram, the capacity must hold the heaviest item (8), and the total weight (26) ships everything in one day.
3. **Write the check.** Usually a greedy pass over the input in O(n): "how many days do I need at this capacity?", then compare with the limit.
4. **Make sure it's monotonic.** Say why a bigger (or smaller) value can't turn a yes into a no. If you can't, binary search doesn't apply.
5. **Search for the boundary**, with the template that matches the question:

| | Smallest value that works | Largest value that works |
|---|---|---|
| Answers look like | no, no, yes, yes | yes, yes, no, no |
| Middle | `mid = lo + (hi - lo) // 2` | `mid = lo + (hi - lo + 1) // 2` (rounds up) |
| `ok(mid)` | `hi = mid` | `lo = mid` |
| not `ok(mid)` | `lo = mid + 1` | `hi = mid - 1` |
| Loop and result | `while lo < hi`, return `lo` | `while lo < hi`, return `lo` |

The "largest" form rounds `mid` up. With `lo = mid` and a middle that rounds down, two candidates left (`hi = lo + 1`) would give `mid = lo` forever.

**Cost.** O(log R × C), where R = `hi − lo + 1` and C is the cost of one check. With answers up to 10⁹ and an O(n) check, that's about 30n steps. A linear scan over the candidates would be O(R × C), far too slow.

### How to spot it

- The question asks for a **minimum or maximum** value: "the least speed", "the smallest largest sum", "the maximum minimum distance".
- There is a **limit** to meet: within h hours, in at most k parts, by day d.
- The answer range is **huge** (up to 10⁹), so trying every value is out.
- "If I knew the answer, could I check it?" has an easy, greedy answer.

### Searching for a split point

The thing you search for can also be a position that splits the data. Take the median of two sorted arrays A (length m) and B (length n). Merging them costs O(m + n), but the median only needs to know which values form the **lower half**. That lower half is the first `i` values of A and the first `j = half − i` values of B, for some `i`. So there is one unknown, `i`, and binary search can find it.

![Two sorted arrays A = 1, 4, 9, 15 and B = 2, 6, 7, 12, 20: taking i = 3 from A puts 9 on the left and 7 on the right, which is wrong, so i must be smaller; taking i = 2 gives a left half of 1, 4, 2, 6, 7 where every value is at most every value on the right, and the median is 7](diagrams/median-partition.drawio.svg)

Only `i` is searched; `j` follows from it, and the check tells you which way to move.

- The split is right when every value on the left is at most every value on the right. Both arrays are sorted, so only the values next to the cuts matter: `A[i − 1] ≤ B[j]` and `B[j − 1] ≤ A[i]`.
- If `A[i − 1] > B[j]`, too many values came from A: move `i` left. If `B[j − 1] > A[i]`, too few: move `i` right. That is the monotonic test.
- A cut at either end has no neighbour on one side. Treat a missing left value as −∞ and a missing right value as +∞.
- With the correct split, an odd total gives the median as the largest left value. An even total gives the average of the largest left value and the smallest right value.
- Search over the shorter array, so `i` runs over `0..min(m, n)` and `j` never goes out of range: O(log min(m, n)).

### Real numbers

When the answer is a real number (a square root, a rate), there is no "next value" to step to. Keep `lo` and `hi` as floats and run a fixed number of halvings, say 60 or 100, or stop when `hi − lo` is below the precision you need. Each halving gains one binary digit of precision.

## In practice

**Smallest value that works: ship weights in order within d days.** The check is a greedy pass: fill each day until the next weight doesn't fit.

```python
def ship_within_days(weights: list[int], days: int) -> int:
    def days_needed(capacity: int) -> int:
        used, load = 1, 0
        for w in weights:
            if load + w > capacity:     # start a new day
                used, load = used + 1, 0
            load += w
        return used

    lo, hi = max(weights), sum(weights)   # the answer is in [lo, hi]
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if days_needed(mid) <= days:
            hi = mid                      # mid works; maybe something smaller does too
        else:
            lo = mid + 1                  # mid fails, so does everything below it
    return lo

print(ship_within_days([4, 8, 3, 6, 5], 3))  # 11
print(ship_within_days([4, 8, 3, 6, 5], 1))  # 26
```

```typescript
function shipWithinDays(weights: number[], days: number): number {
  const daysNeeded = (capacity: number): number => {
    let used = 1, load = 0;
    for (const w of weights) {
      if (load + w > capacity) { used++; load = 0; }  // start a new day
      load += w;
    }
    return used;
  };
  let lo = Math.max(...weights), hi = weights.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (daysNeeded(mid) <= days) hi = mid;   // mid works; maybe something smaller does too
    else lo = mid + 1;                       // mid fails, so does everything below it
  }
  return lo;
}
console.log(shipWithinDays([4, 8, 3, 6, 5], 3)); // 11
console.log(shipWithinDays([4, 8, 3, 6, 5], 1)); // 26
```

`Math.max(...weights)` passes every item as an argument and throws on arrays of a couple of hundred thousand items or more; use a loop or `reduce` there.

**Largest value that works: integer square root.** The largest x with x² ≤ n. The answers are yes, yes, …, no, no, so `mid` rounds up:

```python
def isqrt(n: int) -> int:
    lo, hi = 0, n
    while lo < hi:
        mid = lo + (hi - lo + 1) // 2   # round up, or lo = mid could loop forever
        if mid * mid <= n:
            lo = mid
        else:
            hi = mid - 1
    return lo

print(isqrt(50), isqrt(49), isqrt(1))  # 7 7 1
```

```typescript
function isqrt(n: number): number {
  let lo = 0, hi = n;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo + 1) / 2);  // round up, or lo = mid could loop forever
    if (mid * mid <= n) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
console.log(isqrt(50), isqrt(49), isqrt(1)); // 7 7 1
```

In TypeScript, numbers hold exact integers only up to 2⁵³ (about 9 × 10¹⁵); past that, use `bigint`. Python's integers have no limit, and `math.isqrt` does the job built in.

**The same search with `bisect` (Python 3.10+).** `bisect_left` accepts any sequence and a `key`, and a `range` doesn't build a list, so it can search the candidates directly. It finds the first candidate whose key is `True`:

```python
from bisect import bisect_left

def ship_within_days(weights: list[int], days: int) -> int:
    def fits(capacity: int) -> bool:
        used, load = 1, 0
        for w in weights:
            if load + w > capacity:
                used, load = used + 1, 0
            load += w
        return used <= days

    candidates = range(max(weights), sum(weights) + 1)
    return candidates[bisect_left(candidates, True, key=fits)]

print(ship_within_days([4, 8, 3, 6, 5], 3))  # 11
```

`False` sorts before `True`, so the keys read `False, …, True, …` and the first `True` is the answer. TypeScript has nothing like it; write the loop.

## Pitfalls

- **A check that isn't monotonic.** "Does speed k finish in exactly h hours?" is yes for a few speeds and no on both sides of them; "within h hours" flips once. Phrase the check so a bigger value can only help (or only hurt).
- **Bounds that miss the answer.** A speed of 0 divides by zero, and a capacity below the heaviest item can never work. Make `lo` the smallest value that makes sense and `hi` a value that surely works.
- **Rounding `mid` down with `lo = mid`.** The "largest value" search then loops forever on two candidates. Round up, as in the table.
- **Rounding up a division with floats.** Hours to eat p items at speed k is ⌈p / k⌉. `math.ceil(p / k)` goes through a float and can be off for very large numbers; `(p + k - 1) // k` or `-(-p // k)` stays exact. In TypeScript, `Math.ceil(p / k)` is exact for integers up to 2⁵³.
- **Returning the last `mid` instead of `lo`.** The last middle you checked may have been a "no". When the loop ends, `lo` is the answer.

## Self-check

1. Why must the check be monotonic? What goes wrong if it isn't?
2. In the shipping example, why is `lo = max(weights)` and not 1? Why is `hi = sum(weights)`?
3. A check costs O(n) and the answer lies between 1 and 10⁹. Roughly how many steps does the search take, and how does that compare with trying every value?
4. When you search for the largest value that works, why must `mid` round up?
5. In the median of two sorted arrays, the cut gives `A[i − 1] = 9` and `B[j] = 7`. Which way do you move `i`, and why?

<details>
<summary>Answers</summary>

1. Binary search drops half the candidates after one check, assuming they all give the same answer as the side they're on. If the answers can flip back, the dropped half may hold the real boundary, and the search returns a wrong value without any error.
2. With a capacity below the heaviest item, that item never fits, so no number of days is enough: anything smaller can't be the answer. With the total weight as the capacity, everything ships in one day, so `hi` always works.
3. About log₂ 10⁹ ≈ 30 checks, so about 30n steps. Trying every value is up to 10⁹ × n.
4. With two candidates left, `hi = lo + 1`. A middle that rounds down equals `lo`, and if it works the update `lo = mid` changes nothing, so the loop never ends. Rounding up picks `hi`, and either update shrinks the range.
5. Move `i` left. 9 is on the left side but larger than 7 on the right side, so the lower half took too many values from A. Taking fewer from A (and so more from B) is the only way to fix it.

</details>

## Related

- [Binary search](binary-search.md): the loop, the invariant and the lower bound that this pattern reuses.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why O(log R × n) beats O(R × n) when R is huge.
- [Solving a problem out loud](../01-foundations/solving-a-problem-out-loud.md): spotting a yes/no answer that flips once as a cue for binary search.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `bisect` and its `key` argument in Python.
- [Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md): Find the Duplicate Number in O(n) time and O(1) space with Floyd's algorithm.
- [Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md): minimax paths, solved by binary search on the limit or by Dijkstra with max.

## References

- [bisect: array bisection algorithm (Python docs)](https://docs.python.org/3/library/bisect.html): `bisect_left` and its `key` argument (added in Python 3.10).
- [sort.Search (Go standard library)](https://pkg.go.dev/sort#Search): finds the smallest index at which a yes/no function becomes true, the exact shape of this pattern.
- [std::partition_point (cppreference)](https://en.cppreference.com/w/cpp/algorithm/partition_point): the same boundary search, described as the end of the run where a condition holds.
- [math.isqrt (Python docs)](https://docs.python.org/3/library/math.html#math.isqrt): the built-in integer square root.
