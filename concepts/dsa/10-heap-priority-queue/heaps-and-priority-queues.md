---
title: Heaps and priority queues
track: dsa
section: 10-heap-priority-queue
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Heaps and priority queues

> **TL;DR:** A priority queue always hands back the most important item first: the smallest number, the earliest deadline, the closest point. It is almost always built as a binary heap, a complete binary tree stored in a plain array, where every parent is smaller than or equal to its children, so the minimum sits at index 0. Peeking is O(1), pushing and popping are O(log n), and turning a whole list into a heap is O(n). Python has `heapq`, a min-heap on a list; TypeScript has no heap, so you write a small class.

## Why it matters

Many problems ask for the smallest or largest item again and again while the set keeps changing: the next task to run, the closest place not yet visited, the k-th largest score so far. Sorting once doesn't help when items keep arriving, and scanning for the minimum every time costs O(n). A heap keeps just enough order to answer "what comes next?" cheaply:

| Structure | Read the minimum | Add an item | Remove the minimum |
|---|---|---|---|
| Unsorted array | O(n) | O(1) | O(n) |
| Sorted array (minimum at the end) | O(1) | O(n), to shift items | O(1) |
| Binary heap | O(1) | O(log n) | O(log n) |

The heap is the only row with no O(n) step. That makes it the engine behind top-k questions, merging sorted lists, task schedulers, running medians, and graph algorithms such as Dijkstra's shortest paths and Prim's minimum spanning tree.

## How it works

### A priority queue is the interface, a heap is the structure

A **priority queue** is defined by what it does: push an item with a priority, pop the item with the best priority, peek at it without removing it. A **binary heap** is the usual way to build one. The library priority queues are heaps inside: Python's `queue.PriorityQueue` uses `heapq`, Java's `PriorityQueue` is a heap stored in an array, and C++'s `std::priority_queue` is a heap on top of a vector. Python and Java pop the smallest item first; C++ pops the largest unless you pass a different comparison.

### Two rules: the shape and the order

A binary heap keeps two rules at all times:

1. **Shape.** The tree is *complete*: every level is full except maybe the last, which fills from the left. So it fits in an array with no gaps, and its height is about log₂ n: a million items are only 20 levels deep.
2. **Order.** In a **min-heap**, every parent is smaller than or equal to its children. So the root is the smallest item. A **max-heap** flips the rule, and its root is the largest.

The order rule only links a parent to its children. Siblings, cousins and different branches have no order between them, so the array is **not** sorted: in the heap below, 9 comes before 8 and 5.

![A min-heap of 2, 4, 3, 9, 7, 8, 5 drawn as a tree, with each node's array index, and the same seven values stored in an array; arrows show that index 1's children are at indexes 3 and 4](diagrams/heap-as-array.drawio.svg)

The tree exists only in the index arithmetic: read the array level by level, left to right, and the children of the item at index `i` are at `2i + 1` and `2i + 2`.

With indexes starting at 0:

| Of the item at index `i` | Index |
|---|---|
| Parent | `(i - 1) // 2` |
| Left child | `2i + 1` |
| Right child | `2i + 2` |
| Last item that has a child | `n // 2 - 1` |

### Push: add a leaf, then sift up

1. Append the new item at the end of the array. The shape rule still holds: it's the next free spot on the bottom level.
2. While it is smaller than its parent, swap them. This is called **sifting up**.

Each swap climbs one level, so a push costs at most the height: O(log n). Pushing 1 into `[2, 4, 3, 9, 7, 8, 5]`:

| Step | Array | Where 1 is |
|---|---|---|
| Append | 2, 4, 3, 9, 7, 8, 5, **1** | index 7, child of 9 (index 3) |
| 1 < 9: swap | 2, 4, 3, **1**, 7, 8, 5, 9 | index 3, child of 4 (index 1) |
| 1 < 4: swap | 2, **1**, 3, 4, 7, 8, 5, 9 | index 1, child of 2 (index 0) |
| 1 < 2: swap | **1**, 2, 3, 4, 7, 8, 5, 9 | index 0, the root: stop |

### Pop: move the last leaf to the root, then sift down

1. Remember the root: it's the answer.
2. Move the last item into the root's place and shrink the array by one. The shape is still complete, but the new root is probably too big.
3. While it is bigger than one of its children, swap it with the **smaller** child. This is **sifting down**. The smaller child is the one that can become the parent of the other.

Again at most one swap per level: O(log n). Popping from `[2, 4, 3, 9, 7, 8, 5]`:

| Step | Array | What happened |
|---|---|---|
| Take the root | 2 is returned | |
| Last item to the root | **5**, 4, 3, 9, 7, 8 | 5 is bigger than its children 4 and 3 |
| Swap with the smaller child, 3 | 3, 4, **5**, 9, 7, 8 | 5 now has one child, 8 |
| 5 < 8 | 3, 4, 5, 9, 7, 8 | stop: the order rule holds again |

Removing the root by shifting the whole array left would cost O(n) and scramble every parent and child. Moving the last item keeps the shape intact, so only one path from the root down needs repair.

### Heapify: a whole list in O(n)

Pushing n items one at a time costs O(n log n). Building the heap in place is faster: sift down every item that has a child, starting from the last one (`n // 2 - 1`) and moving back to the root. When an item is sifted down, both subtrees below it are already heaps.

Why it's O(n): half of the items are leaves and don't move at all. A quarter sit one level above the leaves and move at most one level, an eighth at most two, and so on. The total, n/4 · 1 + n/8 · 2 + n/16 · 3 + …, stays below n. The few items that can travel far are the few near the top. `heapq.heapify` does exactly this.

Heapify followed by n pops is **heap sort**: O(n log n) time and no extra memory ([Sorting algorithms](../01-foundations/sorting-algorithms.md)).

### Min-heap or max-heap

The same code makes either kind; only the comparison changes.

- **Python's `heapq` is a min-heap.** For a max-heap of numbers, push `-x` and negate what comes out. Python 3.14 added `heappush_max`, `heappop_max` and `heapify_max`, but online judges and interview pads often run an older Python, and negation works everywhere.
- **Priorities with a payload:** push tuples such as `(priority, item)`. Tuples compare field by field, so equal priorities fall through to comparing the items. That raises a `TypeError` for items that can't be compared, such as dicts, and gives an arbitrary order for the rest. Put a counter in between, `(priority, count, item)`: no two counts are equal, so items are never compared and ties come out in arrival order.
- **TypeScript:** the heap class takes a comparison function, so `(x, y) => x < y` gives a min-heap and `(x, y) => x > y` a max-heap.

### Cost of each operation

| Operation | Cost | Python `heapq` |
|---|---|---|
| Peek at the top | O(1) | `h[0]` |
| Push | O(log n) | `heappush(h, x)` |
| Pop the top | O(log n) | `heappop(h)` |
| Push, then pop (keeps the size) | O(log n) | `heappushpop(h, x)` |
| Pop, then push (keeps the size) | O(log n) | `heapreplace(h, x)` |
| Build from n items | O(n) | `heapify(h)` |
| Find or remove any other item | O(n) | no function: scan the list |
| The k smallest or largest of n items | O(n log k) | `nsmallest(k, xs)`, `nlargest(k, xs)` |

A heap can't find an item in the middle quickly. When an item has to be removed or its priority changed, the usual trick is **lazy deletion**: mark the old entry as dead, push a new one if needed, and skip dead entries when they reach the top. Dijkstra's algorithm does this with outdated distances.

## In practice

**The algorithm by hand.** Interviewers sometimes ask you to build the heap yourself. Push and pop on a plain list:

```python
def heap_push(a: list[int], x: int) -> None:
    a.append(x)                          # new leaf at the end
    i = len(a) - 1
    while i > 0 and a[i] < a[(i - 1) // 2]:
        p = (i - 1) // 2
        a[i], a[p] = a[p], a[i]          # sift up: swap with a bigger parent
        i = p

def heap_pop(a: list[int]) -> int:
    top, last = a[0], a.pop()
    if a:
        a[0] = last                      # the last leaf fills the hole at the root
        i = 0
        while True:                      # sift down: swap with the smaller child
            l, r, best = 2 * i + 1, 2 * i + 2, i
            if l < len(a) and a[l] < a[best]:
                best = l
            if r < len(a) and a[r] < a[best]:
                best = r
            if best == i:
                break
            a[i], a[best] = a[best], a[i]
            i = best
    return top

h = []
for x in [2, 4, 3, 9, 7, 8, 5]:
    heap_push(h, x)
heap_push(h, 1)
print(h)               # [1, 2, 3, 4, 7, 8, 5, 9]
print(heap_pop(h), h)  # 1 [2, 4, 3, 9, 7, 8, 5]
```

**Python's `heapq`.** In real code and in most interviews, use the library. It works on an ordinary list:

```python
import heapq
import itertools

h = [7, 2, 9, 4, 1]
heapq.heapify(h)                     # O(n), in place
heapq.heappush(h, 3)                 # O(log n)
print(h[0])                          # 1: peek, O(1)
print(heapq.heappop(h))              # 1
print(heapq.heappop(h))              # 2

mx = []                              # max-heap: store negatives
for x in [7, 2, 9, 4]:
    heapq.heappush(mx, -x)
print(-heapq.heappop(mx))            # 9

jobs, order = [], itertools.count()  # (priority, counter, item): items are never compared
for priority, name in [(2, "email"), (1, "backup"), (2, "report"), (3, "cleanup")]:
    heapq.heappush(jobs, (priority, next(order), {"name": name}))
while jobs:
    priority, _, job = heapq.heappop(jobs)
    print(priority, job["name"])     # 1 backup, 2 email, 2 report, 3 cleanup
```

**A heap class in TypeScript.** There is nothing built in, so write one. Passing the comparison in makes the same class a min-heap, a max-heap or a heap of objects. The constructor can take starting items and heapify them in O(n):

```typescript
class Heap<T> {
  private a: T[];
  private before: (x: T, y: T) => boolean;   // true when x must come out before y

  constructor(before: (x: T, y: T) => boolean, items: T[] = []) {
    this.before = before;
    this.a = [...items];
    for (let i = (this.a.length >> 1) - 1; i >= 0; i--) this.down(i); // heapify, O(n)
  }

  get size(): number { return this.a.length; }

  peek(): T | undefined { return this.a[0]; }

  push(x: T): void {
    this.a.push(x);
    this.up(this.a.length - 1);
  }

  pop(): T | undefined {
    const a = this.a;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;                              // the last leaf fills the hole at the root
      this.down(0);
    }
    return top;
  }

  private up(i: number): void {                 // sift up
    const a = this.a;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.before(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  private down(i: number): void {               // sift down
    const a = this.a;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let best = i;
      if (l < a.length && this.before(a[l], a[best])) best = l;
      if (r < a.length && this.before(a[r], a[best])) best = r;
      if (best === i) return;
      [a[i], a[best]] = [a[best], a[i]];
      i = best;
    }
  }
}

const minHeap = new Heap<number>((x, y) => x < y, [7, 2, 9, 4, 1]);
minHeap.push(3);
console.log(minHeap.peek(), minHeap.pop(), minHeap.pop()); // 1 1 2

const maxHeap = new Heap<number>((x, y) => x > y);
[7, 2, 9, 4].forEach((x) => maxHeap.push(x));
console.log(maxHeap.pop(), maxHeap.size);                 // 9 3

// Priorities with a payload: lower number first, ties in arrival order
type Job = { priority: number; seq: number; name: string };
const jobs = new Heap<Job>((x, y) => x.priority < y.priority || (x.priority === y.priority && x.seq < y.seq));
const incoming: [number, string][] = [[2, "email"], [1, "backup"], [2, "report"], [3, "cleanup"]];
incoming.forEach(([priority, name], seq) => jobs.push({ priority, seq, name }));
while (jobs.size > 0) {
  const job = jobs.pop()!;
  console.log(job.priority, job.name);                    // 1 backup, 2 email, 2 report, 3 cleanup
}
```

In an interview, say up front that TypeScript has no heap and that you'll write a small one; most interviewers will let you write only `push`, `pop` and `peek`, or even assume the class exists. Fields are assigned in the constructor body rather than with `constructor(private before…)`, because Node's built-in TypeScript support only strips types and rejects that shorthand.

## Pitfalls

- **Reading the heap as a sorted list.** Only `h[0]` means something. `h[1]` is not the second smallest and `h[-1]` is not the largest. To get items in order, pop them.
- **Forgetting to negate back.** With a negated max-heap, every value coming out must be negated again, and with tuples only the priority field is negated: `(-count, word)`, not `-(count, word)`.
- **Tuples that tie and then compare the payload.** `(priority, node)` crashes with a `TypeError` as soon as two priorities are equal and the nodes can't be compared. Add a counter or an index as the second field.
- **Using `heapq` on a list that isn't a heap.** `heappush` and `heappop` assume the list already is one. After building a list with `append`, call `heapify` once first; otherwise the results are silently wrong.
- **A comparison that returns a number.** Writing `(x, y) => x - y` for a comparison that should return true or false breaks the heap: any non-zero number counts as true. That style belongs to `Array.prototype.sort`, not to `before(x, y)`.
- **Expecting to remove or update an item in O(log n).** A heap can't find it without a scan. Use lazy deletion, or a sorted structure if you need both ends and the middle.

## Self-check

1. Is `[1, 5, 2, 8, 6, 3]` a valid min-heap? What are the children of 5?
2. Why does pop move the last item to the root instead of removing the root and shifting the rest left?
3. Building a heap by pushing n items costs O(n log n), but `heapify` costs O(n). Where does the difference come from?
4. In Python you need to pop words by highest count first and, among equal counts, in alphabetical order. What do you push?
5. Why is a binary heap stored in an array and not as nodes with pointers, like a binary search tree?

<details>
<summary>Answers</summary>

1. Yes. 5 is at index 1, so its children are at indexes 3 and 4: 8 and 6, both bigger. 2 at index 2 has one child, 3 at index 5. Every parent is smaller than or equal to its children.
2. Shifting left costs O(n) and changes every item's index, so parents and children no longer line up. Moving the last item to the root keeps the tree complete, and only the path from the root down to where that item settles has to be fixed: O(log n).
3. When pushing, each new item may climb the full height, and most items are on the bottom levels, where the climb is longest. Heapify sifts down instead, so the long trips belong to the few items near the top, while the half of the items that are leaves don't move at all. The sum of all moves is below n.
4. `(-count, word)`. The min-heap pops the most negative count first, which is the highest count, and on equal counts it compares the words, smallest (alphabetically first) first.
5. The shape rule makes the tree complete, so it fills the array with no gaps, and the index arithmetic replaces pointers. That saves memory, keeps items close together in memory, and makes "the last leaf" just the end of the array, which push and pop need.

</details>

## Related

- [Top k and two heaps](top-k-and-two-heaps.md): the patterns built on a heap: a heap of size k, k-way merge, and two heaps for a running median.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `heapq` next to the other built-ins, and a compact TypeScript heap.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): heap sort, which is heapify followed by n pops.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why a tree of height log n gives O(log n) operations.
- [Monotonic deque](../04-sliding-window/monotonic-deque.md): for the maximum of a sliding window, a deque beats a heap.
- [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md): top k by count, with buckets or a heap.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): the complete binary tree a heap is, stored in an array.
- [Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md): Dijkstra, a min-heap with lazy deletion of outdated distances.
- [Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md): Prim's algorithm, a min-heap of the edges leaving a growing tree.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): taking the best choice at each step, which a heap often supplies.
- [Interval problems](../17-intervals/interval-problems.md): a min-heap of end times to count meeting rooms, and a heap of sizes for the smallest interval containing a point.

## References

- [heapq: Heap queue algorithm (Python docs)](https://docs.python.org/3/library/heapq.html): the min-heap functions, the max-heap functions added in Python 3.14, and notes on ties and lazy deletion in a priority queue.
- [Lib/heapq.py (CPython source)](https://github.com/python/cpython/blob/main/Lib/heapq.py): the implementation, with comments on the tournament view of a heap and on saving comparisons when sifting.
- [queue: A synchronized queue class (Python docs)](https://docs.python.org/3/library/queue.html): `PriorityQueue`, a thread-safe priority queue built on `heapq`.
- [PriorityQueue (Java SE 21 API)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html): a priority queue based on a heap, with O(log n) add and poll and linear-time `remove(Object)`.
- [std::priority_queue (cppreference)](https://en.cppreference.com/w/cpp/container/priority_queue): a max-heap by default, with a comparison to turn it into a min-heap.
- [MIT 6.006 Lecture 8: Binary Heaps](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-8-binary-heaps/): the array layout, sift up and down, and linear-time heap building.
