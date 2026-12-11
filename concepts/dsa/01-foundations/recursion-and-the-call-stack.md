---
title: Recursion and the call stack
track: dsa
section: 01-foundations
group: Foundations
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Recursion and the call stack

> **TL;DR:** A recursive function solves a problem by calling itself on a smaller version of it, until it reaches a base case it can answer directly. Each call waits on the call stack until the smaller call returns, so recursion costs stack space as deep as the calls go. Its time is the number of calls times the work per call, which explodes when the same subproblem is solved again and again, unless you cache the answers.

## Why it matters

Trees, graphs (DFS), backtracking, divide and conquer (merge sort) and dynamic programming are all easiest to write recursively. Most later sections lean on it. In interviews, recursion also brings two classic questions: "what is the space complexity?" (the stack) and "what happens with a very deep input?" (the stack overflows).

## How it works

### Base case and recursive case

Every recursive function has two parts:

1. **Base case:** an input small enough to answer without recursion, such as an empty list or `n == 1`.
2. **Recursive case:** do a little work and call the function on a smaller input, one that moves towards the base case.

```python
def fact(n: int) -> int:
    if n <= 1:            # base case
        return 1
    return n * fact(n - 1)  # recursive case: a smaller n
```

```typescript
function fact(n: number): number {
  if (n <= 1) return 1;        // base case
  return n * fact(n - 1);      // recursive case: a smaller n
}
```

### The call stack

Each call gets a **stack frame**: memory for its arguments, local variables and where to return to. A call that is waiting for another call keeps its frame on the stack.

![fact(3) calls fact(2), which calls fact(1); the results come back up](diagrams/recursion-call-stack.drawio.svg)

Each call waits for the one below it, so three frames sit on the stack at the deepest point; the answers then flow back up and each frame is removed as its call returns.

### Trust the smaller call

To write a recursive function, don't trace every call in your head. Assume the call on the smaller input already returns the right answer, and ask only: "given that answer, how do I build mine?" Then check that the base case is right and that every call gets closer to it. For `fact`: if `fact(n - 1)` is right, `n * fact(n - 1)` is right; `fact(1)` is right; and `n` shrinks by one each time.

### What it costs

- **Time = number of calls × work per call.** `fact(n)` makes `n` calls doing O(1) work each: O(n).
- **Space = deepest chain of waiting calls.** `fact(n)` is `n` frames deep: O(n) stack space.
- **Branching multiplies calls.** A function that calls itself twice per level, as the plain Fibonacci function does, makes about 2ⁿ calls.

### Memoisation: solve each subproblem once

```python
from functools import cache

def fib(n: int) -> int:           # about 2^n calls
    return n if n < 2 else fib(n - 1) + fib(n - 2)

@cache
def fib_memo(n: int) -> int:      # n + 1 calls: each n is computed once
    return n if n < 2 else fib_memo(n - 1) + fib_memo(n - 2)

print(fib(30), fib_memo(30))  # 832040 832040
```

```typescript
function fibMemo(n: number, memo = new Map<number, number>()): number {
  if (n < 2) return n;
  if (!memo.has(n)) memo.set(n, fibMemo(n - 1, memo) + fibMemo(n - 2, memo));
  return memo.get(n)!;
}
console.log(fibMemo(30)); // 832040
```

Counted on a laptop, `fib(30)` makes 2,692,537 calls; the cached version makes 31. `fib(30)` and `fib(29)` both need `fib(28)`, and so on down; the cache stores each answer the first time. This is the idea behind dynamic programming.

### How deep can it go?

The stack is limited. CPython stops at a recursion limit of 1,000 frames by default (`sys.getrecursionlimit()`) and raises `RecursionError`. Node.js stops when its stack memory runs out, and throws `RangeError: Maximum call stack size exceeded`: about 12,500 frames of a simple function on Node 22 with default settings, fewer for functions with more local variables.

So recursion is fine for a balanced tree (depth about log n) but not for a linked list or a path of 100,000 nodes. There, use a loop, or replace the call stack with your own stack:

```python
def tree_sum(root) -> int:        # depth-first, without recursion
    total, stack = 0, [root]
    while stack:
        node = stack.pop()
        if node:
            total += node.val
            stack.extend((node.left, node.right))
    return total
```

## In practice

- **When to reach for it:** the input is defined in terms of smaller copies of itself (a tree is a node with two subtrees), or the problem is "try every choice" (backtracking).
- **When to avoid it:** a simple loop does the job, or the depth can reach tens of thousands (long lists, deep paths, big grids in Python).
- **In Python interviews**, it's fine to say "the recursion depth is at most the tree height; for a very deep tree I'd switch to an explicit stack." Raising the limit with `sys.setrecursionlimit` works in practice, but a very high limit can crash the interpreter.

## Pitfalls

- **A missing or wrong base case.** The function recurses forever, until the stack overflows. Check empty input, a single item, and zero.
- **Not getting smaller.** Calling `f(n)` from `f(n)`, or with a slice that can be as big as the input, never reaches the base case.
- **Exponential calls hiding in plain code.** Two recursive calls on overlapping inputs (Fibonacci, many string problems) need a cache.
- **Forgetting stack space.** "O(1) space" is wrong for a recursive solution: say O(depth).
- **Copying data on every call.** Passing `nums[1:]` copies the list each time, adding O(n) per call. Pass an index instead.

## Self-check

1. What are the two parts every recursive function needs, and what goes wrong without the second one moving towards the first?
2. Why is plain recursive Fibonacci slow, and what one change makes it O(n)?
3. What is the space complexity of a recursive sum over a linked list of length n, and why might it fail in Python for n = 50,000?
4. `def count(nums): return 0 if not nums else 1 + count(nums[1:])`. What is its time complexity?

<details>
<summary>Answers</summary>

1. A base case and a recursive case. If the recursive case doesn't move towards the base case, the calls never stop and the stack overflows.
2. It solves the same subproblems over and over, making about 2ⁿ calls. Caching each result (memoisation) means each `n` is computed once: O(n) calls.
3. O(n): one frame per node. 50,000 frames is far above CPython's default limit of 1,000, so it raises `RecursionError`. Use a loop.
4. O(n²): there are `n` calls, and each slice `nums[1:]` copies up to `n` items.

</details>

## Related

- [Big-O: time and space complexity](big-o-time-and-space-complexity.md): counting calls and stack depth.
- [Sorting algorithms](sorting-algorithms.md): merge sort, a recursive divide and conquer.
- [Python and TypeScript for coding interviews](python-and-typescript-for-coding-interviews.md): `functools.cache`, and building a memo with a `Map`.
- [Solving a problem out loud](solving-a-problem-out-loud.md): explaining a recursive solution and its cost.
- [Stacks](../05-stack/stacks.md): the same last-in, first-out structure, used directly to match brackets or replace recursion.
- [Linked lists](../07-linked-list/linked-lists.md): recursive reversal uses one stack frame per node.
- [Tries](../09-tries/tries.md): recursive search for wildcard patterns and grid words, and deep tries that hit Python's recursion limit.
- [Recursion on trees](../08-trees/recursion-on-trees.md): what each call receives and returns on a tree, and a global best for paths.
- [Backtracking](../11-backtracking/backtracking.md): recursion that tries every choice, undoes it and prunes dead branches.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): memoisation grown into a method: state, recurrence, base cases, top-down and bottom-up.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): deep recursive flood fills that hit the limit, and the same search with an explicit stack.
- [Topological sort](../12-graphs/topological-sort.md): a recursive DFS with three states that finds cycles.
- [Eulerian paths](../13-advanced-graphs/eulerian-paths.md): Hierholzer's algorithm, recursive with one frame per edge, or a loop with a stack.
- [Grid and two-sequence DP](../15-2d-dynamic-programming/grid-and-two-sequence-dp.md): top-down DP with two indices, and the recursion limit it runs into.
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): fast exponentiation, a recursion that halves its input.

## References

- [sys.setrecursionlimit (Python docs)](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit): the recursion limit, and why setting it too high can crash.
- [functools.cache (Python docs)](https://docs.python.org/3/library/functools.html#functools.cache): the unbounded cache used for memoisation.
- [MIT 6.006 Introduction to Algorithms, Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/): recursion, recurrences and dynamic programming.
