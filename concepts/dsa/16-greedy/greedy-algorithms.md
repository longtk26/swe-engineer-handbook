---
title: Greedy algorithms
track: dsa
section: 16-greedy
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Greedy algorithms

> **TL;DR:** A greedy algorithm builds its answer one step at a time, takes the choice that looks best right now by a fixed rule, and never goes back on it. It is usually one pass, often after a sort, so O(n) or O(n log n). It is only correct when the local choice can never block the best overall answer, and you show that with one of two arguments: **greedy stays ahead** (after every step, greedy is at least as far along as any other solution) or an **exchange argument** (any best answer can be changed, one swap at a time, into the greedy one without getting worse). Many tempting rules are wrong, so test the rule on small cases before trusting it; when it fails, use [dynamic programming](../14-1d-dynamic-programming/dynamic-programming-basics.md).

## Why it matters

Greedy solutions are the shortest and fastest code in an interview: a loop and one or two variables. The catch is that a wrong greedy rule also looks short and reasonable, passes the examples, and fails on a case nobody tried. That is why interviewers follow a greedy answer with "why does this always work?".

Greedy and dynamic programming (DP) solve the same kind of problem: a best value, or whether something is possible, built from a sequence of choices. They differ in how they treat each choice:

| | Greedy | Dynamic programming |
|---|---|---|
| At each step | commits to the one choice that looks best | tries every option for the last choice |
| Goes back on a choice | never | in effect, yes: every option is kept in the table |
| Cost | usually O(n) or O(n log n) | number of states × work per state, often O(n²) or O(n × total) |
| Correct when | the local choice is provably safe | the problem has optimal substructure |

The wording that hints at greedy: "the fewest jumps", "can you reach", "split into as many pieces as possible", "is there a start that works", together with limits of 10⁵ items, too many for an O(n²) DP.

## How it works

### The shape of a greedy algorithm

1. **Fix an order.** Sort the input by a key (shortest first, earliest end, smallest value), or scan it left to right.
2. **Apply one rule at each step.** Take the item, extend the reach, cut the piece: whatever the rule says looks best now.
3. **Never undo.** The choice stays. There is no recursion and no table.

All the thinking is in the rule. The code is easy; deciding that the rule is right is the hard part.

### Greedy can fail: test the rule first

Two rules that sound right and are wrong:

- **Coins, biggest first.** With coins 1, 3 and 4, make 6 with the fewest coins. Taking the biggest coin that fits gives 4 + 1 + 1, three coins. The best is 3 + 3, two coins. Taking the 4 looked best and blocked the answer. This needs DP: try every coin as the last one ([1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md#unbounded-knapsack-the-fewest-items-to-reach-a-total)).
- **Jumps, as far as possible.** In `[2, 3, 1, 1, 1]`, from index `i` you may jump up to `nums[i]` places. Jumping as far as possible goes 0 → 2 → 3 → 4, three jumps. Going 0 → 1 → 4 takes two. The far landing spot had a small value. A **different** greedy rule is right here (see "By levels" below), so a failed rule doesn't always mean greedy is out: it can mean the rule is wrong.

The cheap check before coding: run the greedy rule against a brute force on many small inputs. A counterexample usually shows up within seconds (the code is under "In practice").

![A decision flow: if there is a choice you can make now and never undo, test it with a brute force on small inputs; if no counterexample appears and you can argue it with stays ahead or an exchange argument, use greedy; otherwise use dynamic programming or backtracking](diagrams/greedy-or-dp.drawio.svg)

Every "no" and every counterexample leads to DP or backtracking; greedy is what's left only when the rule survives both the brute-force test and an argument.

### Arguing that a greedy choice is safe

Interviewers don't expect a formal proof, but they do expect one of these two arguments in a few sentences.

**Greedy stays ahead.** Pick a measure of progress and show that after every step, greedy's progress is at least as good as that of any other solution after the same number of steps. Then greedy can't finish behind.

Example: covering a line with the fewest clips. Greedy takes, at each step, the clip that starts inside the covered part and reaches furthest. After k clips, greedy covers up to some point; any other choice of k clips covers no further, because each of its clips had to start inside a covered part no longer than greedy's, so it couldn't reach past greedy's best. So greedy needs no more clips than anyone.

**Exchange argument.** Take any best answer O. Find the first place where it differs from the greedy answer G. Swap the greedy choice in. Show that the result is still valid and no worse. Repeating the swap turns O into G one step at a time, so G is a best answer too.

![The exchange argument as a loop: start from any best answer O, find the first place it differs from the greedy answer G, swap in the greedy choice, check the result is still valid and no worse, and repeat until O equals G](diagrams/exchange-argument.drawio.svg)

Each swap keeps the answer valid and no worse, so the loop never loses anything on its way from any best answer to the greedy one.

Example: do as many tasks as possible within a time budget, with durations `[4, 2, 7, 1, 3]` and a budget of 8. Greedy sorts them, takes 1, 2 and 3 (6 minutes), and stops, because 4 more would make 10. Why is three the best? Take any set of tasks that fits. If it holds a task that isn't among the shortest ones, swap it for a shorter task it doesn't hold. The total time only goes down, so it still fits, and the count is the same. After enough swaps the set is the shortest tasks, which is what greedy took.

**Why the coin rule fails the same test.** Try the exchange: the best answer for 6 is 3 + 3, and greedy's first choice is 4. Swapping the 4 in for a 3 leaves 4 + 3 = 7, too much, and there's no way to fix it without adding coins. The swap doesn't keep the answer valid and no worse, so the argument breaks, and the counterexample shows it's not just the argument that's missing.

### Common greedy shapes

Most greedy interview problems use one of these rules. Each one comes with the reason it is safe.

**Furthest reach.** Scan left to right and keep `reach`, the furthest index reachable so far. At index `i`, if `i > reach`, you're stuck: nothing before `i` gets to it. Otherwise `reach = max(reach, i + nums[i])`. One number is enough, because every index up to `reach` is reachable: you can always jump shorter than the longest jump. With `[3, 0, 2, 0, 0, 1]`:

| i | nums[i] | reach before | reach after |
|---|---|---|---|
| 0 | 3 | 0 | 3 |
| 1 | 0 | 3 | 3 |
| 2 | 2 | 3 | 4 |
| 3 | 0 | 4 | 4 |
| 4 | 0 | 4 | 4 |
| 5 | 1 | 4 | stuck: 5 > 4 |

**By levels.** For the fewest jumps, group the indexes by the number of jumps needed to reach them. The indexes reachable in exactly k jumps form one window, and the next window runs from just past it to the furthest reach from inside it. This is a breadth-first search where each level is a range of indexes, so no queue is needed. With `[2, 3, 1, 1, 1]`: 0 jumps covers index 0, which reaches 2; one jump covers indexes 1 and 2, which reach 1 + 3 = 4; the last index, 4, is in the next window, so two jumps. The same rule covers a line with the fewest clips.

**Running total with a reset.** On a loop of fuel stops, add `gas[i] − cost[i]` to a running tank. If the total over the whole loop is negative, no start works. Otherwise, whenever the tank drops below zero at stop `i`, no start from the current start up to `i` works either, so the next candidate is `i + 1`, with an empty tank. Why skip them all: every stop between the start and `i` was reached with a tank of zero or more, so starting there instead only throws that fuel away, and the tank at `i` would be even lower. With `gas = [1, 4, 0, 3, 2]` and `cost = [2, 1, 2, 1, 4]` the differences are `−1, 3, −2, 2, −2`: the tank goes below zero at stop 0, so the start moves to 1, and from there it stays at 3, 1, 3, 1. The loop's total is 0, not negative, so stop 1 works. [Kadane's algorithm](kadanes-algorithm.md) uses the same reset for the best subarray sum.

**Smallest first, with counts.** To split cards into runs of consecutive values, look at the smallest card left. Nothing smaller is left to come before it, so it **must** start a run. Take that run, lower the counts, and repeat. With `[3, 1, 2, 2, 4, 3]` and runs of 3: 1 starts `1, 2, 3`; then 2 is the smallest left and starts `2, 3, 4`; every card is used. Keep the counts in a hash map and visit the values in sorted order ([Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md)). When a value has c copies left, it starts c runs at once.

**Filter, then combine.** When combining takes a maximum (or a union, or an OR), a value can only grow. Anything that would push some value past the target can never be used, so drop it first. Combining all the rest is then safe, because none of them overshoots. With target `[5, 4, 6]` and triplets `[5, 1, 2]`, `[1, 4, 7]`, `[2, 4, 6]`, `[3, 3, 3]`: the 7 rules out `[1, 4, 7]`; the others give 5, 4 and 6 at the three places, so the target can be built.

**Last occurrence.** To cut a string into the most pieces with each letter in one piece only, first record where each letter appears for the last time. Scan with `end`, the furthest last occurrence among the letters of the current piece. When `i == end`, every letter seen so far is finished, so cut. The cut can't come earlier, because a letter would cross it, and cutting as soon as you can leaves the most room for later cuts. With `"abacdcd"`, the last `a` is at 2, so the first piece is `"aba"`; then `c` ends at 5 and `d` at 6, so the second is `"cdcd"`: lengths `[3, 4]`.

**A range of possibilities.** When a wildcard can mean several things, don't branch on it: keep the smallest and largest value the state could have. For brackets where `*` can be `(`, `)` or nothing, track `lo` and `hi`, the fewest and most `(` that could still be open. `(` adds 1 to both; `)` takes 1 from both; `*` takes 1 from `lo` and adds 1 to `hi`. If `hi` drops below 0, even reading every `*` as `(` can't save it. `lo` never goes below 0, since a negative open count is never a valid reading. At the end, the string can balance if `lo == 0`. Every value between `lo` and `hi` is reachable, because each character moves the count by at most one, so two numbers stand in for the whole set. With `"(**))"`:

| char | lo | hi |
|---|---|---|
| `(` | 1 | 1 |
| `*` | 0 | 2 |
| `*` | 0 (−1, raised to 0) | 3 |
| `)` | 0 (−1, raised to 0) | 2 |
| `)` | 0 | 1 |

`lo` ends at 0, so it can balance: `(())` with one `*` read as `(` and the other as nothing. Trying all three readings of every `*` would cost O(3ᵏ) for k wildcards; a DP over (position, open count) would cost O(n²); the range costs O(n).

### What it costs

Greedy algorithms are cheap: one pass is O(n), and a sort first makes it O(n log n). Space is O(1) beyond the input, or O(n) for a hash map of counts or last positions. The cost is in the thinking, not in the running.

### Which problems use it

| Problem | Rule | Why it is safe |
|---|---|---|
| Jump Game | furthest reach | every index up to the reach is reachable |
| Jump Game II | by levels | greedy's reach after k jumps is the furthest anyone's is |
| Gas Station | running total with a reset | a start that runs dry at i rules out every start up to i |
| Hand of Straights | smallest card starts a run | nothing smaller is left to come before it |
| Merge Triplets to Form Target Triplet | drop any triplet that overshoots | a maximum never comes back down |
| Partition Labels | cut at the furthest last occurrence | an earlier cut splits a letter; a later one wastes a cut |
| Valid Parenthesis String | track the lowest and highest open count | each step moves the count by at most 1, so the range has no gaps |
| Maximum Subarray | [Kadane's algorithm](kadanes-algorithm.md) | a negative running sum only lowers what follows |

## In practice

**Most tasks within a budget, by exchange argument.** Sort, take the shortest until the next one doesn't fit, and stop: every task after it is at least as long.

```python
def most_tasks(durations: list[int], budget: int) -> int:
    done = used = 0
    for d in sorted(durations):          # shortest first
        if used + d > budget:
            break                        # every task left is at least as long
        used += d
        done += 1
    return done

print(most_tasks([4, 2, 7, 1, 3], 8))  # 3: the tasks of 1, 2 and 3 minutes
```

```typescript
function mostTasks(durations: number[], budget: number): number {
  let done = 0, used = 0;
  for (const d of [...durations].sort((a, b) => a - b)) {  // shortest first
    if (used + d > budget) break;            // every task left is at least as long
    used += d;
    done++;
  }
  return done;
}
console.log(mostTasks([4, 2, 7, 1, 3], 8)); // 3
```

The TypeScript version copies the array before sorting, since `sort` changes it in place, and passes a comparator, because the default sort compares numbers as strings ([Sorting algorithms](../01-foundations/sorting-algorithms.md)).

**Covering a line with the fewest clips, by levels.** Each clip `[start, end]` covers part of the line from 0 to `length`. Among the clips that start inside the covered part, take the one that reaches furthest; if none reaches further, there's a gap.

```python
def min_clips(clips: list[list[int]], length: int) -> int:
    clips = sorted(clips)                # by start
    count, covered, i = 0, 0, 0          # [0, covered) is covered so far
    while covered < length:
        reach = covered
        while i < len(clips) and clips[i][0] <= covered:
            reach = max(reach, clips[i][1])   # every clip that starts in time
            i += 1
        if reach == covered:
            return -1                    # a gap no clip can bridge
        count += 1                       # take the one that reaches furthest
        covered = reach
    return count

print(min_clips([[0, 3], [2, 6], [1, 4], [5, 9], [6, 8], [8, 10]], 10))  # 4
print(min_clips([[0, 2], [3, 5]], 5))  # -1: nothing covers 2 to 3
```

```typescript
function minClips(clips: number[][], length: number): number {
  const sorted = [...clips].sort((a, b) => a[0] - b[0]);  // by start
  let count = 0, covered = 0, i = 0;         // [0, covered) is covered so far
  while (covered < length) {
    let reach = covered;
    while (i < sorted.length && sorted[i][0] <= covered) {
      reach = Math.max(reach, sorted[i][1]); // every clip that starts in time
      i++;
    }
    if (reach === covered) return -1;        // a gap no clip can bridge
    count++;                                 // take the one that reaches furthest
    covered = reach;
  }
  return count;
}
console.log(minClips([[0, 3], [2, 6], [1, 4], [5, 9], [6, 8], [8, 10]], 10)); // 4
console.log(minClips([[0, 2], [3, 5]], 5));  // -1
```

The four clips are `[0, 3]`, `[2, 6]`, `[5, 9]` and `[8, 10]`. The index `i` only moves forward, so after the sort the loop is O(n). Fewest jumps is the same loop, with "the clip from index `j`" being `[j, j + nums[j]]`.

**Testing a greedy rule against a brute force.** Before trusting "biggest coin first", compare it with a DP on every small case. The first failure it finds is the counterexample to bring up in an interview.

```python
def greedy_coins(coins: list[int], total: int) -> int:
    count = 0
    for c in sorted(coins, reverse=True):    # biggest coin first
        count += total // c
        total %= c
    return count if total == 0 else -1

def dp_coins(coins: list[int], total: int) -> int:
    INF = float("inf")
    best = [0] + [INF] * total               # best[t]: fewest coins that make t
    for t in range(1, total + 1):
        best[t] = min((best[t - c] + 1 for c in coins if c <= t), default=INF)
    return best[total] if best[total] < INF else -1

def first_failure():
    for a in range(2, 10):
        for b in range(a + 1, 10):
            for total in range(1, 31):
                coins = [1, a, b]
                if greedy_coins(coins, total) != dp_coins(coins, total):
                    return coins, total
    return None

print(first_failure())  # ([1, 3, 4], 6): greedy uses 3 coins, the best is 2
```

```typescript
function greedyCoins(coins: number[], total: number): number {
  let count = 0;
  for (const c of [...coins].sort((a, b) => b - a)) {  // biggest coin first
    count += Math.floor(total / c);
    total %= c;
  }
  return total === 0 ? count : -1;
}

function dpCoins(coins: number[], total: number): number {
  const best = [0, ...new Array<number>(total).fill(Infinity)];  // fewest coins that make t
  for (let t = 1; t <= total; t++)
    for (const c of coins) if (c <= t) best[t] = Math.min(best[t], best[t - c] + 1);
  return best[total] < Infinity ? best[total] : -1;
}

function firstFailure(): [number[], number] | null {
  for (let a = 2; a < 10; a++)
    for (let b = a + 1; b < 10; b++)
      for (let total = 1; total <= 30; total++)
        if (greedyCoins([1, a, b], total) !== dpCoins([1, a, b], total)) return [[1, a, b], total];
  return null;
}
console.log(firstFailure()); // [ [ 1, 3, 4 ], 6 ]
```

The same harness works for any greedy rule: write the slow, obviously correct version, loop over small inputs, and stop at the first difference.

## Pitfalls

- **Trusting a rule because the examples pass.** The examples in a problem statement rarely contain the case that breaks a wrong rule. Try to break the rule yourself, or run it against a brute force, before writing the final code.
- **Sorting by the wrong key.** To fit the most meetings into one room, sorting by start time fails on `[1, 10], [2, 3], [4, 5]` (it takes the long meeting first and fits one, where two fit), and sorting by length fails on `[1, 5], [4, 7], [6, 10]` (the short middle one blocks both others). Sorting by **end** time is the one that stays ahead: the meeting that ends first leaves the most room.
- **Forgetting the "is it possible at all" check.** In a loop of fuel stops, the reset finds the only candidate start, but it is only valid if the total fuel covers the total cost. Without that check the code returns a start that runs dry.
- **Counting one more step than needed.** When jumping by levels, stop the loop before the last index: arriving there doesn't need another jump. Starting on the last index (a list of length 1) needs zero jumps.
- **Removing one copy at a time.** When a value has c copies and each must start a run, start c runs at once. Removing copies one by one from a sorted list costs O(n) each and makes the whole thing O(n²).

## Self-check

1. With coins 1, 5, 10 and 25, taking the biggest coin first always gives the fewest coins. With coins 1, 3 and 4 it doesn't. Where does the exchange argument break for the second set?
2. In "can you reach the last index", why is it enough to keep one number, the furthest reach, instead of a set of reachable indexes?
3. On a loop of fuel stops, the tank first drops below zero at stop 7 after starting at stop 3. Why can you skip starts 4, 5, 6 and 7 without trying them?
4. In the bracket problem with `*` wildcards, why is it safe to raise `lo` back to 0 when it goes negative, but a failure when `hi` goes negative?
5. To fit the most meetings into one room, which key do you sort by, and what is a short counterexample for sorting by start time?

<details>
<summary>Answers</summary>

1. For the exchange you swap the greedy coin in place of some coins of the best answer and need the result to be valid with no more coins. With 1, 5, 10, 25 that always works (for example, two 10s and a 5 become a 25 and nothing is lost). With 1, 3 and 4, the best answer for 6 is 3 + 3: putting in the 4 means 4 + 3 = 7, too much, and fixing it needs more coins, so the swap makes the answer worse.
2. If you can reach index `r`, you can reach every index before it too, because a jump may always be shorter than the longest allowed. So the reachable indexes are always 0 to `reach`, a range with no gaps, and one number describes it.
3. Every stop from 4 to 7 was reached, on the run from stop 3, with a tank of zero or more: that's the fuel the earlier stops added. Starting at one of them throws that fuel away, so the tank at stop 7 would be the same or lower, and it was already below zero.
4. `lo` going negative means "read some `*` as `)` once too often". Choosing to read one of those `*` as nothing instead fixes it, so 0 is a reachable count. `hi` going negative means that even reading every `*` so far as `(` leaves more `)` than `(`, and no later character can fix a `)` that has nothing to close.
5. By end time: the meeting that ends first leaves the most room for the rest. Sorting by start fails on `[1, 10], [2, 3], [4, 5]`: it takes `[1, 10]`, which blocks both others, where `[2, 3]` and `[4, 5]` fit together.

</details>

## Related

- [Kadane's algorithm](kadanes-algorithm.md): the best subarray sum, with the same "drop a negative running total" rule as the fuel-stop loop.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): what to use when no greedy choice is safe; DP tries every option for the last choice instead of committing to one.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): the fewest coins and fewest squares, where the greedy rule fails and the knapsack DP works.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): most greedy algorithms sort first, and the sort sets their O(n log n) cost.
- [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md): the counts behind "smallest card starts a run".
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): when the best choice changes as you go, a heap hands out the current best in O(log n).
- [Stacks](../05-stack/stacks.md): matching brackets with no wildcards, where a counter or a stack is enough.
- [Backtracking](../11-backtracking/backtracking.md): trying every choice, the brute force a greedy rule is checked against.
- [Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md): two greedy algorithms with a cut argument behind them.
- [Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md): Dijkstra, a greedy choice of the closest unfinished node.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): searching level by level, the idea behind the fewest-jumps rule.
- [Interval problems](../17-intervals/interval-problems.md): keeping the most non-overlapping intervals by earliest end, an exchange argument in practice.

## References

- [Jeff Erickson, *Algorithms*, Chapter 4: Greedy Algorithms](https://jeffe.cs.illinois.edu/teaching/algorithms/book/04-greedy.pdf): greedy choices proved correct with exchange arguments, starting with the order of files on a tape.
- [Guide to Greedy Algorithms (Stanford CS161)](https://web.stanford.edu/class/archive/cs/cs161/cs161.1138/handouts/120%20Guide%20to%20Greedy%20Algorithms.pdf): how to write a correctness proof for a greedy algorithm, with "greedy stays ahead" and exchange arguments.
- [NeetCode roadmap](https://neetcode.io/roadmap): the order of topics and the problem list.
