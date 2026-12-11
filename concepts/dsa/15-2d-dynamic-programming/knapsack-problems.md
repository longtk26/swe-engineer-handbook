---
title: Knapsack problems
track: dsa
section: 15-2d-dynamic-programming
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Knapsack problems

> **TL;DR:** A knapsack problem picks items under a limit: each item has a size (weight, cost, coin value), and the total may not pass a capacity or must hit a target exactly. The state is `dp[i][c]`: the answer using only the first `i` items with capacity `c`. The last choice is whether item `i` is skipped or taken. In **0/1** knapsack each item is used at most once, so "take" reads the row above (`dp[i − 1][c − w]`); in **unbounded** knapsack an item can be reused, so "take" reads its own row (`dp[i][c − w]`). Swap `max` for `+`, `or` or `min` and the same table counts ways, checks reachability or finds the fewest items. It costs O(n × capacity), which is fast only while the capacity is in the thousands, not the billions.

## Why it matters

"Choose some of these items so that their total…" is one of the most common shapes in DP interviews: can this list be split into two equal halves, how many ways can coins make an amount, how many ways can `+` and `−` signs reach a target, what is the most value that fits in a bag. Spotting the knapsack hidden behind the story turns a search over 2ⁿ subsets into a table of n × capacity cells.

The tell: a list of numbers, a **total**, **budget** or **target**, and the words "choose", "subset", "combination" or "ways". The limits confirm it: n up to a few hundred items and a capacity or sum up to a few thousand.

The one-array versions of both knapsacks are in [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md). The full two-dimensional table behind them shows why they work, and how to change them for each kind of question.

## How it works

### The table: items by capacity

Number the items 1 to n; item `i` has weight `w` and value `v`. Then:

- **State:** `dp[i][c]` is the best total value you can get from items 1 to `i` with total weight at most `c`.
- **Last choice:** item `i` is either skipped or taken.
  - Skip it: the best is still `dp[i − 1][c]`.
  - Take it (only if `w ≤ c`): it uses `w` of the capacity, and items 1 to `i − 1` share the rest: `dp[i − 1][c − w] + v`.
  - `dp[i][c]` is the larger of the two.
- **Base case:** row 0 (no items) is all 0.
- **Order:** row by row. **Answer:** `dp[n][capacity]`.

Three items, A (weight 1, value 1), B (weight 3, value 4) and C (weight 4, value 5), and capacity 7:

| items \ capacity | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| none | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| A | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| A, B | 0 | 1 | 1 | 4 | 5 | 5 | 5 | 5 |
| A, B, C | 0 | 1 | 1 | 4 | 5 | 6 | 6 | **9** |

Read the last cell: skipping C leaves 5 (the cell above); taking C leaves capacity 3 for A and B, which is worth 4, so 4 + 5 = 9. The best bag is B and C.

A greedy rule, such as "take the best value per unit of weight first", happens to find this bag, but it breaks easily. With capacity 4 and items X (weight 3, value 5), Y (weight 2, value 3) and Z (weight 2, value 3), greedy takes X (5 per 3 is the best ratio), then nothing else fits: 5. Y and Z together are worth 6. The table tries both options for every item, so it can't be fooled this way.

### 0/1 or unbounded: which row "take" reads

The only difference between the two kinds is where the "take" option looks:

![Two pairs of table rows for an item of weight 3: in 0/1 knapsack the cell for capacity 6 reads capacities 6 and 3 in the row above; in unbounded knapsack it reads capacity 6 above and capacity 3 in its own row](diagrams/knapsack-row-reads.drawio.svg)

In 0/1, both arrows come from the row above, which knows nothing about item `i`, so it can't be taken twice. In unbounded, "take again" reads a cell of the current row that may already include item `i`, so it can be taken as many times as fits.

| | 0/1 knapsack | Unbounded knapsack |
|---|---|---|
| Each item | at most once | any number of times |
| Take reads | `dp[i − 1][c − w]` (row above) | `dp[i][c − w]` (same row) |
| One-array loop over capacity | from high to low | from low to high |
| Typical problems | subset sum, equal partition, Target Sum | Coin Change, Coin Change II, fewest perfect squares |

With one array, the direction of the capacity loop decides which of the two you get. Going from high to low, `best[c − w]` hasn't been updated for this item yet, so it still holds the row above (0/1). Going from low to high, it already has (unbounded). Step by step, with a picture: [0/1 knapsack on one array](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md#01-knapsack-on-one-array-each-item-once).

### One table, several questions

The recurrence always looks at "skip or take". What changes is how the two options combine, and how the table starts:

| Question | `dp[c]` holds | Combine skip and take | Start | A total that can't be made |
|---|---|---|---|---|
| Most value with weight **at most** c | a value | `max(skip, take + v)` | all 0 | – |
| Most value with weight **exactly** c | a value | `max(skip, take + v)` | `dp[0] = 0`, the rest −∞ | stays −∞ |
| Can some items reach exactly c? | true or false | `skip or take` | `dp[0] = true`, the rest false | false |
| How many ways reach exactly c? | a count | `skip + take` | `dp[0] = 1`, the rest 0 | 0 |
| Fewest items to reach exactly c | a count | `min(skip, take + 1)` | `dp[0] = 0`, the rest ∞ | ∞ |

`dp[0] = 1` for counting means "there is one way to make 0: take nothing". Every way of reaching a total is built on top of that one empty choice, so with 0 there the count would stay 0 everywhere.

"At most" and "exactly" differ only in the start. With all zeros, a cell can be reached from any smaller total, so it means "at most". With only `dp[0]` set, a cell is reachable only if the items add up to exactly it.

### Counting ways: combinations or orderings

For a count, the nesting of the two loops decides what is counted. Coins 1, 2 and 5, making 6:

- **Combinations** (1 + 2 and 2 + 1 are the same way): put the **coins in the outer loop**. Each coin is fully added before the next one is considered, so every way is built in one fixed order of coins and counted once. That is the 2-D table, row by row:

  | coins \ amount | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
  |---|---|---|---|---|---|---|---|
  | none | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
  | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
  | 1, 2 | 1 | 1 | 2 | 2 | 3 | 3 | 4 |
  | 1, 2, 5 | 1 | 1 | 2 | 2 | 3 | 4 | **5** |

  The 5 ways: six 1s; 2 + four 1s; 2 + 2 + 1 + 1; 2 + 2 + 2; 5 + 1.
- **Orderings** (1 + 2 and 2 + 1 are different): put the **amounts in the outer loop**, and at each amount try every coin as the last one: `ways[a] = sum of ways[a − coin]`. The counts for 0 to 6 are 1, 1, 2, 3, 5, 9, 15. That isn't a knapsack any more; it's a 1-D DP over the total, like counting ways to climb stairs.

Read the problem for the word that decides it: "combinations" or "the same coins in a different order count once" means coins outside.

### Target sums: turning signs into a subset

"Put `+` or `−` before each number to reach `target`" looks like a search over 2ⁿ sign choices. Split the numbers into the plus group P and the minus group N:

- P − N = target
- P + N = total (every number is in one group)

Adding the two lines: 2P = total + target, so **P = (total + target) / 2**. The question becomes "how many subsets add up to P?", a 0/1 counting knapsack. Two quick checks first: if `total + target` is odd, or `|target| > total`, the answer is 0.

For `[1, 2, 3, 4]` and target 2: total = 10, so P = 6. The subsets that add up to 6 are {2, 4} and {1, 2, 3}, so there are 2 ways: −1 + 2 − 3 + 4 and 1 + 2 + 3 − 4.

A zero needs no special case: in the high-to-low loop, `ways[c] += ways[c − 0]` doubles every count, which is right, since +0 and −0 are two different choices that give the same sum.

The other way is a DP over (index, running sum), with the sum shifted by `total` so it can be used as an array index, or kept in a dictionary. It costs O(n × total) too, and is the natural top-down version: `count(i, s) = count(i + 1, s + x) + count(i + 1, s − x)`.

### Pseudo-polynomial time

The table has n × (capacity + 1) cells, so the cost grows with the **value** of the capacity, not with how many digits it has. That's called pseudo-polynomial. With a capacity of 10⁴ it's fast; with 10⁹ the table can't even be allocated. Knapsack is NP-hard in general, so no known algorithm is polynomial in the number of digits. If the limits give huge capacities with few items (say n ≤ 40), split the items into two halves, list all subset sums of each half, and match them up instead (meet in the middle).

### More than one limit

Each limit is one more index. "The most strings you can take with at most `z` zeros and `o` ones in total" is a knapsack with two capacities: `dp[z][o]`, both loops from high to low for 0/1. The cost multiplies: n × Z × O.

### What it costs

| | Time | Space |
|---|---|---|
| Full table | O(n × C) | O(n × C) |
| One array | O(n × C) | O(C) |
| Python bitset for "which sums are reachable" | O(n × C / 64) word operations | O(C) bits |

Here C is the capacity or target. Keep the full table only when you need to list the chosen items, by walking back: if `dp[i][c] ≠ dp[i − 1][c]`, item `i` was taken, so record it and go to `c − w`.

### Which problems use it

| Problem | Kind | Question | Note |
|---|---|---|---|
| [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/) | 0/1 | can a subset reach total / 2? | an odd total fails at once |
| [Coin Change](https://leetcode.com/problems/coin-change/) | unbounded | fewest coins to reach the amount | start at ∞ |
| [Coin Change II](https://leetcode.com/problems/coin-change-ii/) | unbounded | how many combinations reach the amount | coins in the outer loop |
| [Target Sum](https://leetcode.com/problems/target-sum/) | 0/1 | how many subsets reach (total + target) / 2 | check parity and range first |

## In practice

**0/1 knapsack with one array.** The capacity loop runs from high to low, so `best[c − weight]` still belongs to the earlier items:

```python
def knapsack_01(items: list[tuple[int, int]], capacity: int) -> int:
    best = [0] * (capacity + 1)              # best[c]: top value with total weight ≤ c
    for weight, value in items:
        for c in range(capacity, weight - 1, -1):   # high to low: each item at most once
            best[c] = max(best[c], best[c - weight] + value)
    return best[capacity]

print(knapsack_01([(1, 1), (3, 4), (4, 5)], 7))  # 9: the items weighing 3 and 4
```

```typescript
function knapsack01(items: [number, number][], capacity: number): number {
  const best: number[] = new Array(capacity + 1).fill(0); // best[c]: top value with total weight ≤ c
  for (const [weight, value] of items)
    for (let c = capacity; c >= weight; c--)              // high to low: each item at most once
      best[c] = Math.max(best[c], best[c - weight] + value);
  return best[capacity];
}
console.log(knapsack01([[1, 1], [3, 4], [4, 5]], 7)); // 9
```

Turn the loop around (low to high) and the same code becomes unbounded knapsack.

**Counting the ways to build a total, with or without order.** The two loop nestings side by side:

```python
def count_ways(parts: list[int], total: int, order_matters: bool) -> int:
    ways = [1] + [0] * total                 # one way to make 0: use nothing
    if order_matters:                        # totals outside: 1 + 2 and 2 + 1 both count
        for t in range(1, total + 1):
            ways[t] = sum(ways[t - p] for p in parts if p <= t)
    else:                                    # parts outside: each mix counted once
        for p in parts:
            for t in range(p, total + 1):
                ways[t] += ways[t - p]
    return ways[total]

print(count_ways([1, 2, 5], 6, False), count_ways([1, 2, 5], 6, True))  # 5 15
```

```typescript
function countWays(parts: number[], total: number, orderMatters: boolean): number {
  const ways: number[] = new Array(total + 1).fill(0);
  ways[0] = 1;                                   // one way to make 0: use nothing
  if (orderMatters) {                            // totals outside: 1 + 2 and 2 + 1 both count
    for (let t = 1; t <= total; t++)
      for (const p of parts) if (p <= t) ways[t] += ways[t - p];
  } else {                                       // parts outside: each mix counted once
    for (const p of parts)
      for (let t = p; t <= total; t++) ways[t] += ways[t - p];
  }
  return ways[total];
}
console.log(countWays([1, 2, 5], 6, false), countWays([1, 2, 5], 6, true)); // 5 15
```

**Every reachable subset sum.** In Python an integer can be used as a row of bits: bit `s` is set when some subset adds up to `s`, and one shift-and-or adds a number to every subset at once. TypeScript numbers are only 32 bits wide for bit operations, so it uses a boolean array, looping from high to low:

```python
def subset_sums(nums: list[int]) -> list[int]:
    reachable = 1                            # bit s is set when some subset adds up to s
    for x in nums:
        reachable |= reachable << x          # every old sum, with x added or not
    return [s for s in range(reachable.bit_length()) if reachable >> s & 1]

print(subset_sums([3, 5, 9]))  # [0, 3, 5, 8, 9, 12, 14, 17]
```

```typescript
function subsetSums(nums: number[]): number[] {
  const total = nums.reduce((a, b) => a + b, 0);
  const ok: boolean[] = new Array(total + 1).fill(false);
  ok[0] = true;
  for (const x of nums)
    for (let s = total; s >= x; s--) if (ok[s - x]) ok[s] = true; // high to low: x used once
  return ok.flatMap((yes, s) => (yes ? [s] : []));
}
console.log(subsetSums([3, 5, 9]).join(" ")); // 0 3 5 8 9 12 14 17
```

The shift handles about 64 sums per machine word, so the Python version is many times faster than a loop over sums for "can I reach t?" questions.

## Pitfalls

- **The wrong loop direction on one array.** Low to high on a 0/1 problem lets an item be used twice; high to low on an unbounded problem lets it be used only once. Both give wrong answers without any error.
- **The wrong loop nesting when counting.** Amounts outside and coins inside counts 1 + 2 and 2 + 1 separately. If the problem counts combinations, the coins go outside.
- **Starting a "count the ways" table at 0.** `dp[0]` must be 1, or every count stays 0.
- **Starting an "exactly c" table with all zeros.** For "most value with weight exactly c" or "fewest coins", unreachable totals must start at −∞ or ∞; zeros silently turn it into "at most".
- **Skipping the checks in Target Sum.** If `total + target` is odd or `|target| > total`, P is not a whole number or is out of range; without the check, the code divides badly or indexes outside the array.
- **Trying a greedy rule.** Taking the best value per weight, or the biggest coin first, fails on small examples (coins 1, 3 and 4 for 6: greedy takes 4 + 1 + 1, the best is 3 + 3).

## Self-check

1. An item weighs 2 and is worth 3. With one array and capacity 4, you loop the capacity from low to high for a 0/1 problem. What value ends in `best[4]`, and what went wrong?
2. Coins 2 and 3, amount 5. How many combinations, and how many orderings?
3. `nums = [1, 1, 1]`, target 1. What is P, and how many ways are there?
4. Why does a count of ways start with `dp[0] = 1` and not 0?
5. The capacity is up to 10⁹ but there are only 30 items. Why is the table a bad idea, and what can you do instead?

<details>
<summary>Answers</summary>

1. 6. `best[2]` becomes 3, then `best[4] = best[2] + 3 = 6`, which uses the same item twice. Looping from high to low reads `best[2]` before it is updated, so `best[4]` stays 3.
2. One combination, {2, 3}. Two orderings: 2 + 3 and 3 + 2.
3. total = 3, so P = (3 + 1) / 2 = 2. Any two of the three 1s make 2, so there are 3 ways (the minus sign goes on the remaining 1).
4. `dp[0]` counts the ways to make 0 from no items: exactly one, the empty choice. Every way to reach a larger total is that empty choice plus some items, so the counts are all built from that 1. With 0, nothing could ever be counted.
5. The table needs a cell per capacity value, about 10⁹ cells, too much time and memory. With 30 items, split them into two groups of 15, list each group's 2¹⁵ subset sums, sort one list, and for each sum in the other, binary search for the best partner (meet in the middle).

</details>

## Related

- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): the one-array 0/1 and unbounded knapsack, Coin Change and Partition Equal Subset Sum.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): the recipe, and why space can shrink to one row.
- [Grid and two-sequence DP](grid-and-two-sequence-dp.md): the other common two-index table, over a grid or two strings.
- [Interval and state-machine DP](interval-and-state-machine-dp.md): tables where the second index is a range end or a state.
- [Subsets, combinations and permutations](../11-backtracking/subsets-combinations-and-permutations.md): listing every subset or combination, when the question wants them all and not just a count.
- [Binary search](../06-binary-search/binary-search.md): matching the two halves' subset sums in meet in the middle.

## References

- [MIT 6.006 Lecture 18: Dynamic Programming, Part 4: Rods, Subset Sum, Pseudopolynomial](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-18-dynamic-programming-part-4-rods-subset-sum-pseudopolynomial/): subproblems indexed by an integer amount, subset sum, and what pseudo-polynomial time means.
- [Dynamic Programming I (Kleinberg and Tardos lecture slides, Princeton)](https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/06DynamicProgrammingI.pdf): the knapsack table with its "item i in or out" recurrence.
- [Algorithms, chapter 3: Dynamic Programming (Jeff Erickson)](https://jeffe.cs.illinois.edu/teaching/algorithms/book/03-dynprog.pdf): subset sum by dynamic programming, and turning a backtracking search into a table.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
