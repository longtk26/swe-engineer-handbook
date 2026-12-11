---
title: "Big-O: time and space complexity"
track: dsa
section: 01-foundations
group: Foundations
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Big-O: time and space complexity

> **TL;DR:** Big-O describes how the work (time) or extra memory (space) of a solution grows as the input grows, ignoring constant factors. You read it from the code: steps in a row add up, nested loops multiply, and halving the input each step gives log n. In an interview you state it for every solution, and the input limits tell you which complexity the interviewer expects.

## Why it matters

- **It decides whether a solution passes.** With 100,000 numbers, an O(n²) solution does about 5 billion steps; an O(n) one does 100,000. The first one times out.
- **Interviewers always ask.** "What's the time and space complexity?" follows every solution, and "can you do better?" follows a slow one.
- **The constraints are a hint.** The limits in a problem statement ("n up to 10⁵") tell you roughly which complexity the intended solution has.

## How it works

### Count how the steps grow

Write the cost as a function of the input size `n`, then keep only the part that grows fastest and drop the constants: `3n + 20` is O(n), `n²/2 + n` is O(n²). Big-O is an upper bound on growth; it says nothing about how fast one run is on small inputs.

| Complexity | Name | Typical code | Steps for n = 100,000 |
|---|---|---|---|
| O(1) | constant | index into an array, look up a hash map key | 1 |
| O(log n) | logarithmic | binary search: halve the range each step | 17 |
| O(n) | linear | one loop over the input | 100,000 |
| O(n log n) | linearithmic | sort, then one pass | about 1.7 million |
| O(n²) | quadratic | a loop inside a loop over the same input | 10 billion |
| O(2ⁿ) | exponential | try every subset | far too many |
| O(n!) | factorial | try every ordering | far too many |

### Read it from the code

1. **Steps in sequence add.** A loop over `n` items, then another loop over `n` items, is O(n + n) = O(n).
2. **Nested steps multiply.** For each of `n` items, loop over `n` items: O(n · n) = O(n²).
3. **Halving gives a log.** If each step throws away half of what's left, it takes log₂ n steps to reach one item.
4. **Recursion: calls × work per call.** A function that calls itself twice per level, `n` levels deep, makes about 2ⁿ calls ([Recursion and the call stack](recursion-and-the-call-stack.md)).
5. **Two inputs keep two letters.** Looping over a list of size `n` inside a loop over a list of size `m` is O(n · m), not O(n²).

### Hidden loops

Some single lines loop over their input. Each costs O(n) or more, so one inside a loop makes the loop O(n²):

| Line | Cost | Why |
|---|---|---|
| `x in my_list` / `arr.includes(x)` | O(n) | Checks every item |
| `my_list.pop(0)` / `arr.shift()` | O(n) | Moves every other item one place |
| `my_list[a:b]` / `arr.slice(a, b)` | O(b − a) | Copies the items |
| `s += "x"` in a loop | O(n) per step, in the worst case | Strings can't change, so each step may copy the whole string |
| `sorted(xs)` / `xs.toSorted()` | O(n log n) | A full sort |

### Amortised cost

Appending to a dynamic array (a Python `list`, a JavaScript array) is O(1) **amortised**: most appends are instant, but when the storage is full the array copies everything into a bigger block. Because the block grows by a fixed factor, the copies average out to a constant per append.

### Average and worst case

A hash map lookup is O(1) on average but O(n) in the worst case, when many keys land in the same bucket. Quicksort is O(n log n) on average and O(n²) in the worst case. Say which one you mean: "O(1) on average" is the honest answer for a hash map.

### Space complexity

Space counts the **extra** memory a solution uses as the input grows: a hash set of seen values is O(n); two index variables are O(1). The output is usually not counted. Recursion uses stack space: a recursion `n` levels deep is O(n) space even if it allocates nothing else.

### From constraints to the expected complexity

A rule of thumb: a judge allows roughly 10⁷ to 10⁸ simple steps per second (Python is at the slow end). So:

| Largest n | Complexity that fits | Typical technique |
|---|---|---|
| up to about 10 | O(n!) | try every ordering |
| up to about 20 | O(2ⁿ) | try every subset, backtracking |
| up to about 500 | O(n³) | three nested loops, interval DP |
| up to about 5,000 | O(n²) | two nested loops, 2-D DP |
| up to about 10⁶ | O(n log n) | sorting, heap, binary search |
| larger | O(n) or O(log n) | one pass, hash map, math |

## In practice

Three ways to check whether a list has a duplicate:

```python
def has_duplicate_pairs(nums):      # O(n²) time, O(1) space
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False

def has_duplicate_sorted(nums):     # O(n log n) time, O(n) space for the sorted copy
    s = sorted(nums)
    return any(s[i] == s[i + 1] for i in range(len(s) - 1))

def has_duplicate_set(nums):        # O(n) time, O(n) space
    return len(set(nums)) < len(nums)
```

```typescript
function hasDuplicatePairs(nums: number[]): boolean {  // O(n²) time, O(1) space
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) if (nums[i] === nums[j]) return true;
  return false;
}

function hasDuplicateSet(nums: number[]): boolean {    // O(n) time, O(n) space
  return new Set(nums).size < nums.length;
}
```

Measured on a laptop with 10,000 distinct numbers (the worst case: no duplicate to stop early), the nested loops took 1.2 s in Python and the set took 0.4 ms. In TypeScript on Node, the nested loops took 29 ms for 10,000 numbers and 2.6 s for 100,000: ten times the input, a hundred times the time, as O(n²) predicts.

The trade-off is typical: the faster solutions spend O(n) memory to save time. Say it out loud in an interview: "this uses O(n) extra space for the set; if memory is tight, sorting in place uses less."

## Pitfalls

- **Missing a hidden loop.** `if x in seen_list` inside a loop is O(n²). Use a set.
- **Calling a hash map O(1) without "on average".** The worst case is O(n); interviewers sometimes check that you know.
- **Forgetting the recursion stack.** A recursive tree walk uses O(h) space for a tree of height `h`, even with no other memory.
- **Merging two sizes into one.** Comparing every word in a list of `n` with every word in a list of `m` is O(n · m). Calling it O(n²) hides which input matters.
- **Dropping the dominant term.** Sorting then scanning is O(n log n), not O(n): the sort dominates.

## Self-check

1. A loop over `n` items calls `my_list.index(x)` each time. What is the complexity, and how would you fix it?
2. Why is appending to a Python list O(1) even though it sometimes copies the whole list?
3. A problem says `n ≤ 10⁵`. Is an O(n²) solution likely to be accepted? What complexity should you aim for?
4. A recursive function walks a balanced binary tree with a million nodes. What extra space does it use?

<details>
<summary>Answers</summary>

1. O(n²): `index` scans the list, O(n), once per item. Build a dict from value to index first, then each lookup is O(1) on average, for O(n) overall.
2. The list grows its storage by a constant factor, so copies happen rarely, and their total cost spread over all appends is a constant per append (amortised O(1)).
3. Unlikely: 10¹⁰ steps is far beyond what fits in a second or two. Aim for O(n log n) or O(n).
4. O(log n), about 20 frames, because the recursion is only as deep as the tree's height. An unbalanced tree could be O(n) deep.

</details>

## Related

- [Recursion and the call stack](recursion-and-the-call-stack.md): how to count the cost of recursive calls, and their stack space.
- [Sorting algorithms](sorting-algorithms.md): why sorting costs O(n log n) and when it is worth it.
- [Python and TypeScript for coding interviews](python-and-typescript-for-coding-interviews.md): the cost of each built-in operation.
- [Solving a problem out loud](solving-a-problem-out-loud.md): when to state the complexity in an interview.
- [Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md): the cost of each array operation, and amortised appends.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): O(1) on average, O(n) in the worst case.
- [Prefix sums and products](../02-arrays-and-hashing/prefix-sums-and-products.md): O(n) setup for O(1) range questions.
- [Two pointers](../03-two-pointers/two-pointers.md): an O(n²) pair search turned into an O(n) scan.
- [Back-of-the-envelope estimation](../../system-design/01-foundations/back-of-the-envelope-estimation.md): orders of magnitude for traffic and storage in system design.
- [Sliding window](../04-sliding-window/sliding-window.md): a loop inside a loop that is still O(n), because the inner pointer never moves back.
- [Monotonic deque](../04-sliding-window/monotonic-deque.md): amortised O(1) per item, even though one step can pop many.
- [Monotonic stack](../05-stack/monotonic-stack.md): a while loop inside a for loop that is still O(n), by amortised counting.
- [Binary search](../06-binary-search/binary-search.md): the standard O(log n) algorithm, halving a sorted range each step.
- [Binary search on the answer](../06-binary-search/binary-search-on-the-answer.md): O(log R) checks over a huge range of possible answers.
- [Linked lists](../07-linked-list/linked-lists.md): O(k) to reach the k-th node, O(1) to insert next to a node you hold.
- [Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md): two O(n) phases with O(1) extra space.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): O(log n) operations from a tree of height log n, and why heapify is O(n).
- [Binary search trees](../08-trees/binary-search-trees.md): O(h) operations that are O(log n) only when the tree is balanced.
- [Recursion on trees](../08-trees/recursion-on-trees.md): how recomputing heights at every node turns O(n) into O(n²).
- [Backtracking](../11-backtracking/backtracking.md): where O(2ⁿ) and O(n!) searches come from, and how pruning shrinks them.
- [Subsets, combinations and permutations](../11-backtracking/subsets-combinations-and-permutations.md): the 2ⁿ, C(n, k) and n! answer counts in practice.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): the cost of a DP is its number of states times the work per state.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): costs in two variables, such as O(V + E).
- [Union-find](../12-graphs/union-find.md): amortized near-constant cost, averaged over many operations.
- [Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md): graph costs such as O((V + E) log V) and O(V · E).
- [Kadane's algorithm](../16-greedy/kadanes-algorithm.md): an O(n) scan in place of the O(n²) check of every subarray.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): loops over a fixed 32 or 64 bits, counted as O(1).
- [Interval and state-machine DP](../15-2d-dynamic-programming/interval-and-state-machine-dp.md): why O(n³) interval DP fits only n up to a few hundred.
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): O(log n) from halving the exponent, and the O(log n) digits of a number.

## References

- [Time complexity of operations on built-in types (Python docs)](https://docs.python.org/3/builtins/time-complexity.html): the cost of every list, dict, set and deque operation in CPython.
- [MIT 6.006 Introduction to Algorithms, Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/): lectures on asymptotic analysis and the data structures behind these costs.
- [Big-O Algorithm Complexity Cheat Sheet](https://www.bigocheatsheet.com/): the complexities of common data structures and sorts on one page.
