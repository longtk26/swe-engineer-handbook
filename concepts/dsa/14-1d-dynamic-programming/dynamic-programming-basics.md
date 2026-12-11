---
title: Dynamic programming basics
track: dsa
section: 14-1d-dynamic-programming
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Dynamic programming basics

> **TL;DR:** Dynamic programming (DP) solves a problem by answering smaller versions of it, each one **once**, and building the full answer from them. It works when the same smaller problems come back again and again (**overlapping subproblems**) and the best answer is made from the best answers to smaller ones (**optimal substructure**). To write one, name the **state** (what `dp[i]` means, in one sentence), the **recurrence** (how `dp[i]` comes from earlier entries, usually by looking at the last choice), the **base cases**, and **where the answer is**. Write it top-down as recursion with a cache, or bottom-up as a loop that fills a table. The cost is the number of states times the work per state.

## Why it matters

Many interview problems ask you to choose: which steps to take, which houses to rob, which coins to use. Trying every combination is exponential. DP notices that different combinations run into the same smaller question ("what is the cheapest way to reach step 7?") and answers it once, which turns 2ⁿ work into n or n² work.

The wording that points to DP:

| The problem says… | What DP computes |
|---|---|
| how many ways, count the ways | a sum over the choices |
| minimum, maximum, fewest, longest, cheapest | the best over the choices |
| is it possible, can you | whether any choice works (true or false) |
| …and a greedy rule (always take the biggest) fails on some example | the same thing, without trusting one choice |

When a problem asks for **every** answer (all the subsets, all the ways to split a string), the output itself is exponential, and [backtracking](../11-backtracking/backtracking.md) is the tool. DP fits when it asks for **one number** about all of them.

## How it works

### Two signs that DP applies

1. **Overlapping subproblems.** The plain recursive solution calls itself on the same input many times. For `f(n) = f(n − 1) + f(n − 2)`, both `f(n − 1)` and `f(n − 2)` need `f(n − 3)`, and the repeats multiply all the way down.
2. **Optimal substructure.** The best answer for a big input is built from the best answers for smaller inputs. The cheapest route to step 7 ends with a move from step 5 or step 6, and the part before that move must itself be the cheapest route to 5 or 6.

![The call tree of f(5) for f(n) = f(n − 1) + f(n − 2): 15 calls, 9 of them repeats shown in orange; storing each answer the first time leaves a table of six values, f(0) to f(5)](diagrams/memo-collapses-recursion-tree.drawio.svg)

Every orange call repeats work a blue call has already done; with each answer stored the first time, the 15 calls shrink to 6 values, and for f(40) the gap is 331 million calls against 41 values.

The recursion behind this is in [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md), which shows the same cache on Fibonacci.

### The recipe

Work through these five steps, in this order, before writing any code:

1. **State.** Say in one sentence what `dp[i]` means, with its units. "`dp[i]` is the lowest total cost to reach stone `i`." If you can't say it, you can't write the recurrence.
2. **Recurrence.** Look at the **last choice** that leads to state `i`, and list the options. Each option points to a smaller state. Combine them: `min` or `max` for a best answer, `+` for a count, `or` for "is it possible".
3. **Base cases.** The smallest states, which the recurrence can't reach below: `dp[0]`, sometimes `dp[1]`, or an empty prefix.
4. **Order.** Compute a state only after the states it reads. For `dp[i]` reading `dp[i − 1]` and `dp[i − 2]`, that means `i` from small to large.
5. **Answer.** Say where it is: `dp[n]`, `dp[n − 1]`, or the best over all `dp[i]`.

Then the cost: **time = number of states × work per state**, and **space = number of states** (less with the space saving below).

### A worked example: the frog

A frog sits on stone 0 of a row of stones with heights `h`. From stone `i` it can jump to stone `i + 1` or `i + 2`, and a jump costs the difference in height, `|h[i] − h[j]|`. What is the cheapest way to reach the last stone?

1. **State:** `dp[i]` is the lowest total cost to reach stone `i`.
2. **Recurrence:** the last jump into stone `i` came from `i − 1` or from `i − 2`, so
   `dp[i] = min(dp[i − 1] + |h[i] − h[i − 1]|, dp[i − 2] + |h[i] − h[i − 2]|)`.
3. **Base cases:** `dp[0] = 0` (it starts there), and `dp[1] = |h[1] − h[0]|` (only one way in).
4. **Order:** `i` from 2 up to `n − 1`.
5. **Answer:** `dp[n − 1]`.

With `h = [10, 30, 40, 20, 50]`:

| i | h[i] | From i − 1 | From i − 2 | dp[i] |
|---|---|---|---|---|
| 0 | 10 | | | 0 |
| 1 | 30 | 0 + 20 | | 20 |
| 2 | 40 | 20 + 10 = 30 | 0 + 30 = 30 | 30 |
| 3 | 20 | 30 + 20 = 50 | 20 + 10 = 30 | 30 |
| 4 | 50 | 30 + 30 = 60 | 30 + 10 = 40 | **40** |

Two routes tie at 40: 0 → 1 → 2 → 4 (20 + 10 + 10) and 0 → 2 → 4 (30 + 10). At stone 2 both options cost 30, and the code below keeps the first one it finds. There are n states with O(1) work each, so O(n) time, where trying every route is O(2ⁿ).

### Counting, optimising, deciding

The same state and the same "last choice" give three kinds of question. Only the way you combine the options and the base case change:

| Question | Combine | Base case | Unreachable state |
|---|---|---|---|
| How many ways? | add the options | the empty case counts as **1** way | 0 |
| Fewest, cheapest, longest? | `min` or `max` of the options | 0 cost for the empty case | ∞ (or −∞ for a maximum) |
| Is it possible? | `or` of the options | `True` for the empty case | `False` |

The empty case counting as one way surprises people: there is exactly one way to climb zero stairs, which is to do nothing. With 0 there, every count built on it would be 0.

### Choosing the state: "first i items" or "ending at i"

Most 1-D states mean one of two things, and the choice decides where the answer is:

- **Using the first `i` items** (a prefix): `dp[i]` is the best for `nums[0..i−1]`, whatever is or isn't picked. The answer is `dp[n]`. Used for take or skip, splitting a string, reaching a step.
- **Ending exactly at item `i`**: `dp[i]` is the best for something that must include `nums[i]` as its last item, such as a subarray or a subsequence. The answer is the best over **all** `dp[i]`, because the best one can end anywhere. Used for the longest increasing subsequence and the best subarray.

When the recurrence won't come out, the state usually holds too little. "Ending at `i`" often fixes it, because it pins down the last item, and the last item is what the next step needs to know.

### Top-down: recursion with a cache

Write the recurrence as a recursive function, then add a cache so each state is computed once. This is **memoisation**. It follows the recurrence word for word, so it is the fastest to write correctly, and it only computes the states the answer actually needs.

The costs: one stack frame per level of recursion, which reaches n here (Python stops at 1,000 by default), and the overhead of a function call and a cache lookup per state.

### Bottom-up: fill a table

Make an array of the states, fill in the base cases, and loop in the order from step 4 so every state reads only filled entries. This is **tabulation**. There is no recursion, so no depth limit, and the loop makes the order, and therefore the space saving, easy to see.

| | Top-down (memoisation) | Bottom-up (tabulation) |
|---|---|---|
| Written as | recursion plus a cache | a loop over a table |
| Order of states | found by the recursion | chosen by you |
| States computed | only the ones reached | all of them |
| Extra cost | stack depth, call overhead | none beyond the table |
| Space saving | hard | easy: keep only the rows or values still needed |
| Good first step in an interview | yes: brute force, then add the cache | often the final version |

A common route in an interview is to write the plain recursion first, point out the repeated calls, add the cache, then turn it into a loop if there's time.

### Space saving: keep only what the recurrence reads

If `dp[i]` reads only `dp[i − 1]` and `dp[i − 2]`, everything older is dead once you've moved on. Keep two variables and shift them each step: O(n) space becomes O(1). In general, if the recurrence looks back at most k entries, keep k values. The catch: once old entries are gone, you can't walk back through the table to find **which** choices gave the answer.

### Getting the choices back

The table holds the best **value**. To get the route itself, start at the answer and ask, at each state, which option produced its value; step to that state and repeat. Or record the winning option for each state as you fill the table (a "parent" array) and follow it back from the end. Both need the full table, not the space-saved version.

## In practice

**The frog, top-down.** `functools.cache` stores each call's result by its arguments ([Python docs](https://docs.python.org/3/library/functools.html#functools.cache)). The cache lives inside the outer function, so every call to `frog_cost` starts with an empty one.

```python
from functools import cache

def frog_cost(h: list[int]) -> int:
    @cache
    def best(i: int) -> int:                    # lowest cost to reach stone i
        if i == 0:
            return 0
        if i == 1:
            return abs(h[1] - h[0])
        return min(best(i - 1) + abs(h[i] - h[i - 1]),
                   best(i - 2) + abs(h[i] - h[i - 2]))
    return best(len(h) - 1)

print(frog_cost([10, 30, 40, 20, 50]))  # 40
```

```typescript
function frogCost(h: number[]): number {
  const memo = new Map<number, number>();
  const best = (i: number): number => {          // lowest cost to reach stone i
    if (i === 0) return 0;
    if (i === 1) return Math.abs(h[1] - h[0]);
    if (memo.has(i)) return memo.get(i)!;
    const r = Math.min(best(i - 1) + Math.abs(h[i] - h[i - 1]),
                       best(i - 2) + Math.abs(h[i] - h[i - 2]));
    memo.set(i, r);
    return r;
  };
  return best(h.length - 1);
}

console.log(frogCost([10, 30, 40, 20, 50])); // 40
```

**Bottom-up, with the route.** The `came_from` array records the winning option for each stone, so the route can be read back from the end.

```python
def frog_route(h: list[int]) -> tuple[int, list[int]]:
    n = len(h)
    dp = [0] * n
    came_from = [0] * n
    for i in range(1, n):
        dp[i], came_from[i] = dp[i - 1] + abs(h[i] - h[i - 1]), i - 1
        if i >= 2 and dp[i - 2] + abs(h[i] - h[i - 2]) < dp[i]:
            dp[i], came_from[i] = dp[i - 2] + abs(h[i] - h[i - 2]), i - 2
    route, i = [n - 1], n - 1
    while i > 0:
        i = came_from[i]
        route.append(i)
    return dp[-1], route[::-1]

print(frog_route([10, 30, 40, 20, 50]))  # (40, [0, 1, 2, 4])
```

```typescript
function frogRoute(h: number[]): [number, number[]] {
  const n = h.length;
  const dp = new Array<number>(n).fill(0);
  const cameFrom = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    dp[i] = dp[i - 1] + Math.abs(h[i] - h[i - 1]);
    cameFrom[i] = i - 1;
    if (i >= 2 && dp[i - 2] + Math.abs(h[i] - h[i - 2]) < dp[i]) {
      dp[i] = dp[i - 2] + Math.abs(h[i] - h[i - 2]);
      cameFrom[i] = i - 2;
    }
  }
  const route = [n - 1];
  for (let i = n - 1; i > 0; ) { i = cameFrom[i]; route.push(i); }
  return [dp[n - 1], route.reverse()];
}

console.log(frogRoute([10, 30, 40, 20, 50])); // [ 40, [ 0, 1, 2, 4 ] ]
```

**Bottom-up in O(1) space.** Two variables hold the costs for the two stones behind the current one.

```python
def frog_cost_small(h: list[int]) -> int:
    two_back, one_back = 0, 0                   # dp[i - 2], dp[i - 1]
    for i in range(1, len(h)):
        jump2 = two_back + abs(h[i] - h[i - 2]) if i >= 2 else float("inf")
        cur = min(one_back + abs(h[i] - h[i - 1]), jump2)
        two_back, one_back = one_back, cur      # shift the window by one stone
    return one_back

print(frog_cost_small([10, 30, 40, 20, 50]))  # 40
```

```typescript
function frogCostSmall(h: number[]): number {
  let twoBack = 0, oneBack = 0;                  // dp[i - 2], dp[i - 1]
  for (let i = 1; i < h.length; i++) {
    const jump2 = i >= 2 ? twoBack + Math.abs(h[i] - h[i - 2]) : Infinity;
    const cur = Math.min(oneBack + Math.abs(h[i] - h[i - 1]), jump2);
    twoBack = oneBack;                           // shift the window by one stone
    oneBack = cur;
  }
  return oneBack;
}

console.log(frogCostSmall([10, 30, 40, 20, 50])); // 40
```

**Counting with the same shape.** How many different routes reach the last stone? Same state, same last choice, but add the options, and the start counts as one route. This is the Fibonacci numbers again.

```python
def frog_routes(n: int) -> int:                 # routes from stone 0 to stone n - 1
    two_back, one_back = 0, 1                   # "stone -1" has no routes; stone 0 has one
    for _ in range(1, n):
        two_back, one_back = one_back, one_back + two_back
    return one_back

print([frog_routes(n) for n in range(1, 8)])  # [1, 1, 2, 3, 5, 8, 13]
```

```typescript
function frogRoutes(n: number): number {         // routes from stone 0 to stone n - 1
  let twoBack = 0, oneBack = 1;                  // "stone -1" has no routes; stone 0 has one
  for (let i = 1; i < n; i++) [twoBack, oneBack] = [oneBack, oneBack + twoBack];
  return oneBack;
}

console.log(Array.from({ length: 7 }, (_, k) => frogRoutes(k + 1)).join(" ")); // 1 1 2 3 5 8 13
```

## Pitfalls

- **Starting with code instead of the state.** Write the one-sentence meaning of `dp[i]` first. Most wrong DP solutions have a state that means two things in two places, such as "up to `i`" in the recurrence and "ending at `i`" in the answer.
- **A memo check that fails on 0.** `if memo[i]:` treats a stored 0 or `False` as missing, so those states are computed again and the solution turns exponential. Test `i in memo`, `memo.has(i)`, or compare with `None`/`undefined`.
- **Caching on a list.** `functools.cache` needs hashable arguments, so passing a list raises `TypeError`, and passing a slice copies it on every call. Pass indexes and keep the list in the enclosing function.
- **Deep top-down recursion.** With n = 10,000, a memoised recursion goes 10,000 calls deep: past Python's limit of 1,000 and near Node's. Use the bottom-up loop when the state can be that deep.
- **Off by one in the table size.** A state over "the first `i` items" runs from 0 to n, so the table needs n + 1 entries. A state "ending at `i`" runs from 0 to n − 1.
- **Saving space and then needing the route.** If the problem asks for the choices, not just the value, keep the whole table or a parent array.
- **Trusting greedy without a proof.** "Always take the biggest coin" gives 4 + 1 + 1 for 6 with coins 1, 3 and 4, where 3 + 3 is better. If you can't argue why the greedy choice is always safe, use DP.

## Self-check

1. What are the two properties that make DP work, and which one does a cache take advantage of?
2. For "the fewest jumps to reach the end", what does the empty case return, and what does it return for "how many ways to reach the end"? Why do they differ?
3. A recurrence reads `dp[i − 1]`, `dp[i − 2]` and `dp[i − 3]`. How much space does the bottom-up version need, at least?
4. When would you pick top-down over bottom-up?
5. A problem asks for the longest subarray with some property. Is "`dp[i]` = the best for the first `i` items" or "`dp[i]` = the best that ends at `i`" the better state, and where is the answer?

<details>
<summary>Answers</summary>

1. Overlapping subproblems and optimal substructure. The cache uses the first: since the same states come back, storing each answer once removes the repeated work. The second is what makes the recurrence correct.
2. 0 jumps for the fewest, and 1 way for the count. A minimum builds on the cost of doing nothing, which is 0. A count builds on the number of ways to do nothing, which is exactly one; with 0 there, every sum built on it would stay 0.
3. O(1): three variables for the last three values, shifted each step (O(n) for the full table if the route is needed).
4. When only a few of the possible states are needed for the answer, when the right order to fill a table is hard to see, or as a quick first version from the brute-force recursion. Bottom-up is better when the recursion would be too deep or when you want to save space.
5. "Ends at `i`": a subarray must be continuous, so the next item can only extend a subarray that ends right before it. The answer is the best over all `dp[i]`, not `dp[n − 1]`.

</details>

## Related

- [1-D dynamic programming patterns](1-d-dynamic-programming-patterns.md): the recurring shapes (take or skip, splitting a string, knapsack, increasing subsequences, palindromes) built on this recipe.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): the memoised Fibonacci this builds on, and the recursion limit that top-down DP runs into.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): counting states times work per state.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `functools.cache` in Python and a `Map` as a memo in TypeScript.
- [Backtracking](../11-backtracking/backtracking.md): trying every choice; when the same partial state comes back, a cache turns it into DP.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): committing to one choice per step instead of trying them all, and how to tell when that is safe.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): counting the bits of 0..n with the recurrence bits[i] = bits[i >> 1] + (i & 1).
- [Grid and two-sequence DP](../15-2d-dynamic-programming/grid-and-two-sequence-dp.md): the same recipe with two indices, over a grid or two strings.
- [Knapsack problems](../15-2d-dynamic-programming/knapsack-problems.md): the full items-by-capacity table behind the one-array knapsacks, and counting ways.
- [Interval and state-machine DP](../15-2d-dynamic-programming/interval-and-state-machine-dp.md): tables over ranges, and an extra index for a state such as holding a share.

## References

- [MIT 6.006 Lecture 15: Dynamic Programming, Part 1: SRTBOT, Fib, DAGs, Bowling](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-15-dynamic-programming-part-1-srtbot-fib-dags-bowling/): a step-by-step recipe for DP (subproblems, relation, topological order, base cases, original problem, time) and memoisation.
- [Jeff Erickson, *Algorithms*, Chapter 3: Dynamic Programming](https://jeffe.cs.illinois.edu/teaching/algorithms/book/03-dynprog.pdf): from recursion with repeated calls to memoisation and tables, with many worked examples.
- [functools.cache (Python docs)](https://docs.python.org/3/library/functools.html#functools.cache): the unbounded cache used for top-down DP, and the hashable-argument rule.
