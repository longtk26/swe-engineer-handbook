---
title: Interval and state-machine DP
track: dsa
section: 15-2d-dynamic-programming
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Interval and state-machine DP

> **TL;DR:** Two more ways to pick the second index. In **interval DP**, `dp[l][r]` is the answer for the piece of the input from `l` to `r`; it is built from shorter pieces inside it, so the table is filled in order of length. The recurrence either trims the ends (`dp[l + 1][r − 1]`) or tries every split point `k`, which costs O(n³). When an action changes its neighbours, as when bursting balloons, choose `k` as the **last** action in the range: its neighbours are then the fixed ends. In **state-machine DP**, `dp[i][s]` is the best result after step `i` while in state `s` (holding a share, resting, free). Draw the states and the moves between them; each arrow is one term of the recurrence.

## Why it matters

Some problems don't fit "first `i` items" or "two prefixes". Asking for the longest palindrome you can keep by deleting characters, the cheapest order to multiply a chain of matrices, or the best order to burst balloons is a question about **every sub-range**, and the answer for a range is built from smaller ranges inside it. Recognising this shape is most of the work; the code is a triple loop.

Other problems have rules about **what you did before**: after selling a share you must wait a day; you may hold at most one share; you can't rob two houses in a row; you may make at most `k` trades. The input is a single sequence, but the best choice on day `i` depends on the mode you're in. Adding that mode as a second index turns the rules into a few lines of arithmetic.

The tells:

- **Interval:** "merge", "burst", "remove", "cut" or "multiply" things in some order, where the cost depends on neighbours or on the range; "the best way to split"; palindromes inside a string; n up to a few hundred (O(n³) fits).
- **State machine:** "cooldown", "fee", "at most k transactions", "can't do X twice in a row", "you can be in one of these modes".

## How it works

### Interval DP: answers for every range

The state is `dp[l][r]`: the answer for the part of the input from index `l` to index `r`. A range of length 1 (or 0) is the base case, and a range is built from strictly shorter ranges inside it. So:

- **Order:** fill by length, from short ranges to the full one. An equivalent order is `l` from right to left with `r` from `l` to the right, since every range inside `[l, r]` then comes first.
- **Answer:** `dp[0][n − 1]`, the whole input.
- **Table:** only the upper triangle `l ≤ r` is used.

The recurrence comes in two shapes.

**Trim the ends.** Look at the two end elements, and drop one or both. The longest palindromic subsequence (the longest palindrome you can keep by deleting characters) of `s[l..r]`:

- if `s[l] == s[r]`, both ends belong to it: `dp[l][r] = dp[l + 1][r − 1] + 2`;
- otherwise one end is not in it: `dp[l][r] = max(dp[l + 1][r], dp[l][r − 1])`;
- base: `dp[l][l] = 1`.

For `ABCBDA` (rows are `l`, columns are `r`):

| l \ r | 0 A | 1 B | 2 C | 3 B | 4 D | 5 A |
|---|---|---|---|---|---|---|
| **0** | 1 | 1 | 1 | 3 | 3 | **5** |
| **1** | | 1 | 1 | 3 | 3 | 3 |
| **2** | | | 1 | 1 | 1 | 1 |
| **3** | | | | 1 | 1 | 1 |
| **4** | | | | | 1 | 1 |
| **5** | | | | | | 1 |

The corner, 5, is `ABCBA`: the outer `A`s match, and inside them `BCB` (`dp[1][3] = 3`) is a palindrome. That's O(n²) cells with O(1) work each.

**Try every split.** The last step of the work divides the range at some point `k`, and both sides are smaller ranges: `dp[l][r] = best over k of dp[l][k] + dp[k + 1][r] + cost(l, k, r)`. There are O(n²) ranges and up to n choices of `k` each, so O(n³) time.

Multiplying a chain of matrices is the classic case. Multiplying an a × b matrix by a b × c one costs a · b · c scalar multiplications, and the order of the products changes the total a lot. Four matrices with sizes 4 × 10, 10 × 3, 3 × 12 and 12 × 20 (`dims = [4, 10, 3, 12, 20]`), where `cost[l][r]` is the cheapest way to multiply matrices `l` to `r`:

| l \ r | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| **0** | 0 | 120 | 264 | **1080** |
| **1** | | 0 | 360 | 1320 |
| **2** | | | 0 | 720 |
| **3** | | | | 0 |

For the full chain, splitting after matrix 1 gives `120 + 720 + 4 · 3 · 20 = 1080`: multiply the first two, the last two, then the two results. Splitting after matrix 0 would cost 2120, and splitting after matrix 2 would cost 1224.

### The last choice in a range

Sometimes an action in the middle of a range changes the cost of everything around it. Bursting a balloon earns its number times its current neighbours', and then those neighbours become adjacent. If you pick the balloon `k` to burst **first** in a range, its two sides are no longer independent: the balloons next to `k` will become neighbours of each other, so the left side's best plan depends on the right side.

Choose `k` as the balloon burst **last** in the range instead. Pad the row with a 1 at each end, and let `dp[l][r]` be the best score from bursting every balloon strictly between `l` and `r`, with `l` and `r` still standing:

![A row of balloons 1, 3, 5, 2, 4, 6, 1 with ends l and r: choosing the 2 as the last balloon burst splits the range into the left part, 3 and 5 between ends 1 and 2, and the right part, 4 and 6 between ends 2 and 1](diagrams/interval-last-choice.drawio.svg)

While `k` is still standing, the balloons on its left only ever see `l` and `k` as their outer neighbours, and those on its right only `k` and `r`: the two sides are separate problems. When `k` finally goes, everything else between `l` and `r` is gone, so it earns `v[l] · v[k] · v[r]`. So:

`dp[l][r] = max over l < k < r of dp[l][k] + dp[k][r] + v[l] · v[k] · v[r]`, with `dp[l][l + 1] = 0` (nothing between them).

Here the ranges are **open** (the ends aren't burst), which is why `dp[l][k]` and `dp[k][r]` share `k`. The matrix-chain table uses **closed** ranges and splits into `[l, k]` and `[k + 1, r]`. Decide which one your `dp[l][r]` means before writing the loops; mixing them is the usual bug.

The same "what happens last?" idea works for cutting a stick at given marks (the first cut splits the stick, then each side is separate) and for removing boxes or merging stones with costs.

### State-machine DP: one more index for the mode

When the rules depend on what happened before, list the **states** you can be in after each step, and the **moves** allowed between them. Then `dp[i][s]` is the best result after step `i`, ending in state `s`, and every move becomes one term of the recurrence.

Trading one stock with a cooldown has three states at the end of each day:

![State diagram with three states: rest, free to buy; hold, owning one share; sold, just sold and resting tomorrow. Buy moves from rest to hold, sell from hold to sold, the next day moves sold back to rest, and rest and hold can wait](diagrams/stock-cooldown-states.drawio.svg)

There is no arrow from sold to hold: the day after a sale you can only rest. That missing arrow is the whole cooldown rule.

Each arrow into a state becomes an option in its recurrence (p is today's price):

- `hold[i] = max(hold[i − 1], rest[i − 1] − p)`: kept the share, or bought today from rest.
- `sold[i] = hold[i − 1] + p`: sold today.
- `rest[i] = max(rest[i − 1], sold[i − 1])`: stayed at rest, or yesterday's sale has cooled down.

Start with `hold = −∞` (you can't hold before buying), `sold = −∞` and `rest = 0`. The answer is `max(sold, rest)` after the last day; ending in `hold` is never better than not having bought.

For prices `[3, 1, 4, 2, 6]`:

| day | price | hold | sold | rest |
|---|---|---|---|---|
| 0 | 3 | −3 | −∞ | 0 |
| 1 | 1 | −1 | −2 | 0 |
| 2 | 4 | −1 | 3 | 0 |
| 3 | 2 | −1 | 1 | 3 |
| 4 | 6 | −1 | **5** | 3 |

The answer is 5: buy at 1, sell at 6. Without the cooldown, selling at 4 on day 2 and buying again at 2 on day 3 would make 3 + 4 = 7, but on day 3 `hold` can only come from `rest[2] = 0`, because the profit of 3 is still in `sold`. The table respects the rule without any special case.

Each day reads only the day before, so three variables replace the table: O(n) time, O(1) space. Update them all at once (a tuple assignment), or save the old values first, because each new value must be computed from yesterday's numbers.

**Other machines in the same family:**

| Problem | States | What changes |
|---|---|---|
| Trading with a fee per sale | free, hold | the sell arrow subtracts the fee |
| At most k trades | (trades used, holding or not) | a buy moves from j trades to j + 1; 2k + 1 states |
| House Robber | robbed the last house, didn't | "rob" is only allowed from "didn't" |
| Paint houses, no two neighbours the same colour | the colour of the last house | each colour can come from any other colour |

The state can also be a small set encoded as a number (a bitmask), when the rule depends on which items you have used so far; that's the same idea with up to 2ᵏ states.

### What it costs

| Pattern | States | Work per state | Time | Space |
|---|---|---|---|---|
| Interval, trim the ends | n² / 2 | O(1) | O(n²) | O(n²), or O(n) row by row |
| Interval, try every split | n² / 2 | O(n) | O(n³) | O(n²) |
| State machine | n × number of states | O(number of moves) | O(n · S) | O(S) with variables |

O(n³) is fine for n up to about 300–500 in Python and a little more in TypeScript, which is why interval problems come with small limits.

### Which problems use it

| Problem | Pattern | State | Recurrence in one line |
|---|---|---|---|
| Burst Balloons | interval, last choice | best for the open range `(l, r)` | max over the last balloon `k` of left + right + `v[l] · v[k] · v[r]` |
| Best Time to Buy and Sell Stock with Cooldown | state machine | hold, sold, rest after day `i` | the three arrows above |
| Longest Palindromic Substring and Palindromic Substrings | interval, trim the ends | is `s[l..r]` a palindrome | ends equal and `s[l + 1..r − 1]` is one; expanding around the centre does the same in O(1) space |

## In practice

**The cheapest order to multiply a chain of matrices.** Fill by length; the last multiplication splits the range after `k`:

```python
def matrix_chain(dims: list[int]) -> int:
    """Matrix i has dims[i] rows and dims[i + 1] columns. Fewest scalar multiplications for the product."""
    n = len(dims) - 1
    cost = [[0] * n for _ in range(n)]           # cost[l][r]: best for matrices l..r; one matrix costs 0
    for length in range(2, n + 1):               # shorter ranges first
        for l in range(n - length + 1):
            r = l + length - 1
            cost[l][r] = min(cost[l][k] + cost[k + 1][r] + dims[l] * dims[k + 1] * dims[r + 1]
                             for k in range(l, r))   # the last multiplication splits after k
    return cost[0][n - 1]

print(matrix_chain([4, 10, 3, 12, 20]))  # 1080
```

```typescript
function matrixChain(dims: number[]): number {
  const n = dims.length - 1;
  const cost = Array.from({ length: n }, () => new Array<number>(n).fill(0)); // one matrix costs 0
  for (let length = 2; length <= n; length++)            // shorter ranges first
    for (let l = 0; l + length - 1 < n; l++) {
      const r = l + length - 1;
      cost[l][r] = Infinity;
      for (let k = l; k < r; k++)                         // the last multiplication splits after k
        cost[l][r] = Math.min(cost[l][r], cost[l][k] + cost[k + 1][r] + dims[l] * dims[k + 1] * dims[r + 1]);
    }
  return cost[0][n - 1];
}
console.log(matrixChain([4, 10, 3, 12, 20])); // 1080
```

To print the order of the products, also store the best `k` for each range and recurse on it.

**Trading with a fee on each sale: a two-state machine.** `free` is the best profit while holding nothing, `hold` the best while holding one share:

```python
def max_profit_with_fee(prices: list[int], fee: int) -> int:
    free, hold = 0, float("-inf")            # best profit so far, without or with a share
    for p in prices:
        free, hold = max(free, hold + p - fee), max(hold, free - p)  # sell (pay the fee) or buy
    return free

print(max_profit_with_fee([4, 1, 6, 3, 9, 2], 2))  # 7
```

```typescript
function maxProfitWithFee(prices: number[], fee: number): number {
  let free = 0, hold = -Infinity;            // best profit so far, without or with a share
  for (const p of prices) [free, hold] = [Math.max(free, hold + p - fee), Math.max(hold, free - p)];
  return free;
}
console.log(maxProfitWithFee([4, 1, 6, 3, 9, 2], 2)); // 7
```

Two trades, 1 → 6 and 3 → 9, make (5 − 2) + (6 − 2) = 7, more than one long trade 1 → 9, which makes 8 − 2 = 6. With no fee the same code allows unlimited trades; the fee is what makes small trades not worth it.

## Pitfalls

- **Filling an interval table row by row from the top.** `dp[0][5]` needs `dp[1][4]`, which is in a later row. Loop by length, or run `l` from right to left.
- **Choosing the first action instead of the last.** In Burst Balloons, "which balloon goes first" leaves two halves that interact, and the recurrence comes out wrong. Ask which one goes last, with the ends fixed.
- **Mixing open and closed ranges.** Decide whether `dp[l][r]` includes `l` and `r`. Burst Balloons uses open ranges with padding; matrix chain uses closed ranges. The split terms and the base cases follow from that choice.
- **Updating state variables one at a time.** If `rest = max(rest, sold)` runs before `hold = max(hold, rest − p)`, the buy reads today's `rest`, which already includes yesterday's sale: you buy the day after selling, and the cooldown is gone. Use a tuple assignment, or copy yesterday's values first.
- **Starting impossible states at 0.** Holding a share before buying one must start at −∞; with 0 you'd "sell" a share you never paid for.
- **A missing or extra arrow.** Draw the state diagram before coding. A cooldown that lets `sold` go straight to `hold`, or a state that can be entered from nowhere, is easy to see in the picture and hard to see in the code.

## Self-check

1. Why can't an interval table be filled with `l` from 0 upwards and `r` from `l` upwards?
2. In Burst Balloons, why does choosing the last balloon make the two sides independent, when choosing the first doesn't?
3. In the cooldown machine, which arrow is missing compared with unlimited trading, and what would adding it allow?
4. What is the cost of an interval recurrence that tries every split, and roughly how large can n be?
5. Design the states for "at most 2 trades, one share at a time". How many are there?

<details>
<summary>Answers</summary>

1. `dp[l][r]` reads `dp[l + 1][…]`, a row further down, which this order hasn't filled yet. Filling by length (or `l` from right to left) guarantees every shorter range inside `[l, r]` is ready.
2. The last balloon `k` stands until both sides are gone, so balloons on the left only ever have `l` and `k` as outer neighbours, and those on the right only `k` and `r`. If `k` goes first, the balloons beside it become neighbours of each other, so what happens on one side changes the scores on the other.
3. The arrow from sold straight to hold (buying the day after a sale). With it, the machine is ordinary unlimited trading, where you can sell one day and buy the next.
4. O(n²) ranges × O(n) splits = O(n³). About n ≤ 300–500 in Python.
5. Track trades started and whether you hold: no trade yet; holding in trade 1; done with 1 trade; holding in trade 2; done with 2 trades. That's 5 states, 2k + 1 for k trades.

</details>

## Related

- [Grid and two-sequence DP](grid-and-two-sequence-dp.md): tables over a grid or two prefixes, filled row by row.
- [Knapsack problems](knapsack-problems.md): a second index for the capacity.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): the recipe, and keeping only the values the recurrence reads.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): take or skip as a two-state machine, and palindromes by expanding around the centre.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why O(n³) limits n to a few hundred.

## References

- [MIT 6.006 Lecture 17: Dynamic Programming, Part 3: APSP, Parens, Piano](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-17-dynamic-programming-part-3-apsp-parens-piano/): subproblems over substrings and choosing the last operation, applied to arithmetic parenthesization.
- [MIT 6.006 Lecture 15: Dynamic Programming, Part 1: SRTBOT, Fib, DAGs, Bowling](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-15-dynamic-programming-part-1-srtbot-fib-dags-bowling/): the SRTBOT recipe for defining subproblems, relations and a topological order.
- [Dynamic Programming I (Kleinberg and Tardos lecture slides, Princeton)](https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/06DynamicProgrammingI.pdf): RNA secondary structure, a DP over intervals filled in order of length.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
