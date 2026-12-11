---
title: Python and TypeScript for coding interviews
track: dsa
section: 01-foundations
group: Foundations
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Python and TypeScript for coding interviews

> **TL;DR:** Most interview problems need the same handful of tools: a dynamic array, a hash map, a hash set, a stack, a queue, a heap and a sort with a key. Python has all of them built in (`list`, `dict`, `set`, `collections.deque`, `heapq`, `bisect`). TypeScript has arrays, `Map` and `Set`, but no queue with a fast pop from the front and no heap, so you write those in a few lines. Know what each operation costs, because a slow one inside a loop changes the complexity.

## Why it matters

In a 45-minute interview there is no time to look up an API or debug a shared-reference bug. Knowing the tools by heart lets you write the solution as fast as you can say it, and knowing their costs lets you state the complexity with confidence.

## How it works

### The toolkit side by side

| Need | Python | TypeScript | Cost |
|---|---|---|---|
| Dynamic array | `a = []`, `a.append(x)`, `a.pop()` | `const a: number[] = []`, `a.push(x)`, `a.pop()` | O(1) amortised at the end |
| Hash map | `d = {}`, `d.get(k, 0)`, `k in d` | `const m = new Map<K, V>()`, `m.get(k) ?? 0`, `m.has(k)` | O(1) on average |
| Hash set | `s = set()`, `s.add(x)`, `x in s` | `const s = new Set<T>()`, `s.add(x)`, `s.has(x)` | O(1) on average |
| Counting | `Counter(nums)`, `.most_common(k)` | `m.set(x, (m.get(x) ?? 0) + 1)` | O(n) to build |
| Group into lists | `defaultdict(list)` | `m.set(k, [...(m.get(k) ?? []), x])`, or get-or-create | O(1) on average per item |
| Stack | `list`: `append`, `pop` | array: `push`, `pop` | O(1) |
| Queue (FIFO) | `deque`: `append`, `popleft` | array plus a head index (below) | O(1) |
| Min-heap | `heapq.heappush(h, x)`, `heapq.heappop(h)`, `h[0]` | write a small class (below) | O(log n) push and pop, O(1) peek |
| Binary search on a sorted list | `bisect.bisect_left(a, x)` | write it (section 06) | O(log n) |
| Sort with a key | `sorted(a, key=f)`, `a.sort(key=f)` | `a.toSorted(cmp)`, `a.sort(cmp)` | O(n log n) |
| Infinity | `float("inf")` | `Infinity` | |
| Integer division | `a // b` (rounds down) | `Math.floor(a / b)` (rounds down), `Math.trunc(a / b)` (towards zero) | |
| Character code | `ord("a")`, `chr(97)` | `"a".charCodeAt(0)`, `String.fromCharCode(97)` | |
| Composite key | a tuple: `d[(r, c)]` | a string: ``m.get(`${r},${c}`)`` | |

Python's `dict` and JavaScript's `Map` both keep keys in insertion order, which helps when the problem wants the first item seen.

### A queue in TypeScript

`arr.shift()` moves every remaining item, so treat it as O(n). For BFS, keep a head index instead:

```typescript
const queue: number[] = [1];
for (let head = 0; head < queue.length; head++) {
  const node = queue[head];         // O(1) "pop from the front"
  if (node < 4) queue.push(node * 2, node * 2 + 1);
}
console.log(queue.join(" ")); // 1 2 3 4 5 6 7
```

### A heap in TypeScript

A binary heap stores a tree in an array: the children of index `i` are at `2i + 1` and `2i + 2`, and every parent is no bigger than its children, so the smallest item is at index 0.

```typescript
class MinHeap<T> {
  private a: T[] = [];
  private less: (x: T, y: T) => boolean;
  constructor(less: (x: T, y: T) => boolean) { this.less = less; }
  get size() { return this.a.length; }
  peek(): T | undefined { return this.a[0]; }
  push(x: T): void {
    const a = this.a;
    a.push(x);
    for (let i = a.length - 1, p = (i - 1) >> 1; i > 0 && this.less(a[i], a[p]); i = p, p = (i - 1) >> 1)
      [a[i], a[p]] = [a[p], a[i]];          // sift up
  }
  pop(): T | undefined {
    const a = this.a, top = a[0], last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {                  // sift down
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

const h = new MinHeap<number>((x, y) => x < y);
[5, 1, 4, 2].forEach((x) => h.push(x));
console.log(h.pop(), h.pop(), h.size); // 1 2 2
```

Python's `heapq` is a min-heap too. For a max-heap, push negated values; for objects, push tuples such as `(priority, index, item)` so ties never compare the items themselves.

## In practice

The two most common moves, counting and "top k", in both languages:

```python
from collections import Counter
import heapq

words = ["go", "py", "go", "ts", "go", "py"]
counts = Counter(words)
print(counts.most_common(2))                                # [('go', 3), ('py', 2)]
print(heapq.nlargest(2, counts, key=counts.get))            # ['go', 'py']
```

```typescript
const words = ["go", "py", "go", "ts", "go", "py"];
const counts = new Map<string, number>();
for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
console.log([...counts].sort((a, b) => b[1] - a[1]).slice(0, 2)); // [ [ 'go', 3 ], [ 'py', 2 ] ]
```

## Pitfalls

- **Shared rows in a grid.** Python's `[[0] * m] * n` and TypeScript's `Array(n).fill([])` put the *same* row object in every slot, so changing one row changes all of them. Use `[[0] * m for _ in range(n)]` and `Array.from({ length: n }, () => [])`.
- **Arrays as `Map` or `Set` keys in TypeScript.** Keys are compared by reference, so `m.get([1, 2])` doesn't find a key set with another `[1, 2]`. Use a string key such as `"1,2"`.
- **`%` and division with negative numbers.** Python's `-7 % 3` is `2` and `-7 // 3` is `-3`; JavaScript's `-7 % 3` is `-1`, and `Math.trunc(-7 / 3)` is `-2`. Use `((a % n) + n) % n` in TypeScript for a non-negative remainder.
- **Large integers in TypeScript.** `number` is exact only up to 2⁵³ − 1 (`Number.MAX_SAFE_INTEGER`). Products of large values lose precision; use `BigInt` or take the remainder as you go. Python's integers never overflow.
- **O(n) operations that look O(1).** `list.pop(0)`, `list.insert(0, x)`, `arr.shift()`, `arr.unshift(x)`, `x in list` and `arr.includes(x)` all scan or move the whole list.
- **JavaScript's default sort.** Without a comparator, numbers are sorted as strings ([Sorting algorithms](sorting-algorithms.md)).

## Self-check

1. You need a queue for BFS. Which structure do you use in Python, and what do you do in TypeScript, and why not `list.pop(0)` or `arr.shift()`?
2. How do you get a max-heap from Python's `heapq`?
3. Why does `new Set([[1, 2]]).has([1, 2])` return `false` in TypeScript, and how do you fix it?
4. What does `grid = [[0] * 3] * 3; grid[0][0] = 1` leave in `grid`?

<details>
<summary>Answers</summary>

1. `collections.deque` with `append` and `popleft`, both O(1). In TypeScript, an array with a head index that moves forward. `pop(0)` and `shift()` move every remaining item, O(n) per pop, which makes BFS O(n²).
2. Push negated values (`-x`) and negate again when you pop, or push `(-priority, item)` tuples.
3. `Set` compares arrays by reference, and the two `[1, 2]` arrays are different objects. Store a string key such as `"1,2"`.
4. `[[1, 0, 0], [1, 0, 0], [1, 0, 0]]`: all three rows are the same list.

</details>

## Related

- [Big-O: time and space complexity](big-o-time-and-space-complexity.md): the hidden O(n) operations in each language.
- [Sorting algorithms](sorting-algorithms.md): `sorted` with a key, and comparators in TypeScript.
- [Recursion and the call stack](recursion-and-the-call-stack.md): `functools.cache` and a memo `Map`.
- [Solving a problem out loud](solving-a-problem-out-loud.md): writing the code while explaining it.
- [Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md): lists, arrays and strings in depth.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): how `dict`, `set`, `Map` and `Set` work inside.
- [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md): `Counter` and `defaultdict` at work.
- [Monotonic deque](../04-sliding-window/monotonic-deque.md): `collections.deque` at both ends, and the head-index array in TypeScript.
- [Stacks](../05-stack/stacks.md): the list or array as a stack, and what popping an empty one does in each language.
- [Binary search](../06-binary-search/binary-search.md): `bisect_left` and `bisect_right` in Python, and writing the loop in TypeScript.
- [Binary search on the answer](../06-binary-search/binary-search-on-the-answer.md): `bisect` with `key` over a `range` of candidate answers.
- [Combining a hash map and a linked list](../07-linked-list/combining-a-hash-map-and-a-linked-list.md): OrderedDict and an insertion-ordered Map as ready-made LRU caches.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): how heapq and a TypeScript heap class work inside, and what each operation costs.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): breadth-first search with `collections.deque` and a head-index queue.
- [Dynamic programming basics](../14-1d-dynamic-programming/dynamic-programming-basics.md): `functools.cache` and a `Map` memo used for top-down DP.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): deque and the head-index queue driving BFS.
- [Interval problems](../17-intervals/interval-problems.md): sorting pairs by a key in Python and with a comparator in TypeScript.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): Python's unbounded integers versus TypeScript's 32-bit bitwise operators and >>>.
- [Matrix techniques](../18-math-and-geometry/matrix-techniques.md): grids without shared rows, and in-place changes in both languages.
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): safe integers, BigInt, negative modulo and float comparison in practice.

## References

- [Time complexity of operations on built-in types (Python docs)](https://docs.python.org/3/builtins/time-complexity.html): the cost of each list, dict, set and deque operation.
- [collections (Python docs)](https://docs.python.org/3/library/collections.html): `deque`, `Counter` and `defaultdict`.
- [heapq (Python docs)](https://docs.python.org/3/library/heapq.html): the min-heap functions, `nlargest` and `nsmallest`.
- [bisect (Python docs)](https://docs.python.org/3/library/bisect.html): binary search on sorted lists.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): keys of any type, compared by reference, iterated in insertion order.
- [Modules: TypeScript (Node.js docs)](https://nodejs.org/api/typescript.html): how Node runs `.ts` files by stripping erasable types.
