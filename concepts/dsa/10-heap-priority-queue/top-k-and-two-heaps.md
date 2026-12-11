---
title: Top k and two heaps
track: dsa
section: 10-heap-priority-queue
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Top k and two heaps

> **TL;DR:** To keep the k largest items, use a **min-heap** of at most k items: a new item replaces the top only if it beats it, so the heap always holds the k best seen so far and its top is the k-th largest. That costs O(n log k) and works on a stream. A heap of the front items of k sorted lists merges them in O(N log k). Two heaps, a max-heap for the lower half and a min-heap for the upper half, keep a running median: each new number costs O(log n), and the median is read from the two tops in O(1).

## Why it matters

Sorting answers most "best k" questions in O(n log n), but it needs all the data at once and does more work than asked. A heap does only what's needed: it keeps k items, or the front of each list, or the two halves around the middle. The wording that points to these patterns:

| The problem says… | Pattern |
|---|---|
| k largest, k smallest, k closest, k most frequent | Heap of size k |
| the k-th largest or smallest, especially in a stream | Heap of size k; quickselect when the array is fixed |
| merge k sorted lists, the newest items from several feeds | K-way merge |
| always take the biggest (or most urgent) next | Max-heap, often with a queue for items that must wait |
| median of a stream, balance two halves | Two heaps |

## How it works

### Top k: a heap of size k, of the opposite kind

To keep the **k largest** items:

1. Keep a **min-heap**. While it holds fewer than k items, push each new one.
2. After that, compare each new item with the top, which is the smallest of the k kept. If the new item is bigger, pop the top and push the new item. If not, skip it: it can't be in the top k.
3. At the end, the heap holds the k largest items, and its top is the k-th largest.

The heap is the opposite kind of what you're looking for because the top is the item to throw away: the weakest of the current best k. For the **k smallest** or **k closest**, keep a max-heap of size k for the same reason.

With `5, 1, 8, 3, 9, 4` and k = 3:

| New item | Heap after it (smallest first) | Top = the 3rd largest so far |
|---|---|---|
| 5 | 5 | |
| 1 | 1, 5 | |
| 8 | 1, 5, 8 | 1 |
| 3 | 3, 5, 8 | 3 (3 beat 1, which was dropped) |
| 9 | 5, 8, 9 | 5 (9 beat 3) |
| 4 | 5, 8, 9 | 5 (4 doesn't beat 5: skipped) |

Each step costs O(log k) because the heap never grows past k, so the whole pass is **O(n log k)** time and **O(k)** extra space. With k = 10 the heap is only about 4 levels deep, so even a billion items cost a few billion basic steps, and the items never have to be in memory together.

The same heap answers the **k-th largest in a stream**: keep it between calls. Each new number is one O(log k) step, and the answer is always the top. Until k numbers have arrived, there is no k-th largest yet.

Other ways to get the top k, and when each one wins:

| Approach | Time | Extra space | Best when |
|---|---|---|---|
| Sort, then take k | O(n log n) | O(n) | Simplest; fine when n is small or you need everything sorted anyway |
| Heap of size k | O(n log k) | O(k) | k is much smaller than n, or the data streams in |
| Heapify everything, pop k times | O(n + k log n) | O(n) | All data at hand and in a list you may change |
| Quickselect | O(n) on average, O(n²) at worst | O(1) | One k-th value from a fixed array |
| Bucket sort by count | O(n) | O(n) | Top k most frequent, where counts are at most n |

The last row is in [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md).

### Quickselect: the k-th largest without a heap

Quickselect uses the partition step of quicksort ([Sorting algorithms](../01-foundations/sorting-algorithms.md)) but follows only one side:

1. Pick a random pivot and split the range into items smaller than it, equal to it, and bigger than it.
2. The k-th largest sits at index `n - k` of the sorted order. If that index falls in the "equal" block, the pivot is the answer. Otherwise keep only the side that holds the index and repeat.

On average each round keeps about half of the range, so the work is n + n/2 + n/4 + … ≈ 2n: **O(n)**. A bad pivot every time gives O(n²), which a random pivot makes very unlikely. Splitting into three blocks matters when values repeat: with only "smaller" and "not smaller", an array of a hundred thousand equal values removes one item per round and turns quadratic.

Quickselect reorders the input and needs all of it at once. A heap of size k does neither, so it is the safer default in an interview; mention quickselect as the faster option for a fixed array.

### K-way merge

To merge k sorted lists, the next output is always the smallest of the k front items. A min-heap holds exactly those fronts:

1. Push the first item of each non-empty list, together with which list it came from and its position.
2. Pop the smallest, write it out, and push the next item from **the same list**.
3. Repeat until the heap is empty.

![Three sorted lists A: 1, 6, 9; B: 2, 3, 10; C: 4, 8 feed their front items into a min-heap; popping (1, A) outputs 1, then A's next item (6, A) is pushed, and repeating gives 1, 2, 3, 4, 6, 8, 9, 10](diagrams/k-way-merge.drawio.svg)

The heap never holds more than one item per list, so each step costs O(log k), and N items in total cost **O(N log k)**.

Two common variations:

- **Merge only the first few.** A news feed shows the 10 newest posts from everyone a user follows. Each person's posts are already in time order, so merge their lists newest first and stop after 10 pops: O(F + 10 log F) for F people, however many posts each one has.
- **Linked lists.** The heap holds nodes instead of indexes, and "the next item" is `node.next`. In Python, add a counter or the list's index to each tuple, because two nodes with equal values can't be compared.

### Greedy choices with a max-heap

Some problems are simulations where each round acts on the largest item: smash the two heaviest stones together, run the task that has the most copies left. A max-heap gives the largest in O(log n) per round, and any leftover goes back with a push.

When an item can't be chosen again right away, such as a task that needs a cooldown before it may run again, park it outside the heap. A plain queue works, holding each parked item with the time it becomes ready. Items enter the queue in time order and all wait the same length, so the queue stays sorted by ready time, and its front is always the next one to return to the heap. If the heap is empty while items are still waiting, those time units are idle.

### Two heaps for a running median

The median splits the numbers into a lower half and an upper half. Keep each half in its own heap, with the tops facing the middle:

- `low`: a **max-heap** with the smaller half. Its top is the largest of the small numbers.
- `high`: a **min-heap** with the larger half. Its top is the smallest of the big numbers.

![The numbers 1, 4, 5, 6, 7, 9 split into a max-heap holding 5, 1, 4 and a min-heap holding 6, 9, 7; the two tops, 5 and 6, give the median (5 + 6) / 2 = 5.5](diagrams/two-heaps-median.drawio.svg)

Only the two tops matter for the median; everything else just has to stay on the correct side.

Two rules hold after every insert:

1. Every number in `low` is smaller than or equal to every number in `high`.
2. The sizes are equal, or `low` has one more.

Then the median is the top of `low` when the count is odd, and the average of the two tops when it's even.

Inserting `x` in three steps keeps both rules without any special cases:

1. Push `x` into `low`.
2. Pop the top of `low` and push it into `high`. Whatever was the largest of the lower side moves up, so rule 1 holds.
3. If `high` now has more items than `low`, pop its top and push it back into `low`. Rule 2 holds.

That's at most five heap operations, O(log n), and the median itself is O(1). Adding 4, 9, 1, 6, 5, 7:

| Add | `low` (max-heap) | `high` (min-heap) | Median |
|---|---|---|---|
| 4 | 4 | | 4 |
| 9 | 4 | 9 | (4 + 9) / 2 = 6.5 |
| 1 | 1, 4 | 9 | 4 |
| 6 | 1, 4 | 6, 9 | (4 + 6) / 2 = 5 |
| 5 | 1, 4, 5 | 6, 9 | 5 |
| 7 | 1, 4, 5 | 6, 7, 9 | (5 + 6) / 2 = 5.5 |

When 1 arrives, it goes into `low`, 4 moves up to `high`, and since `high` is now bigger, 4 moves straight back: `low` keeps 1 and 4.

Two follow-ups interviewers like:

- **The numbers have a small range**, say 0 to 100. Count them in an array of 101 slots and walk the counts to the middle: O(1) to add and O(101) to find the median.
- **Numbers also leave**, as in the median of a sliding window. A heap can't remove from the middle, so mark the leaving numbers and drop them when they reach a top (lazy deletion), keeping a separate count of the real size of each half.

## In practice

The TypeScript versions use the `Heap` class from [Heaps and priority queues](heaps-and-priority-queues.md), whose constructor takes a function that says which of two items comes out first.

**The k largest items:**

```python
import heapq

def k_largest(nums: list[int], k: int) -> list[int]:
    heap = []                              # min-heap of the k largest so far
    for x in nums:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:                  # beats the weakest of the k
            heapq.heapreplace(heap, x)     # pop the top and push x in one O(log k) step
    return heap                            # heap[0] is the k-th largest

top = k_largest([5, 1, 8, 3, 9, 4], 3)
print(sorted(top), top[0])  # [5, 8, 9] 5
```

```typescript
function kLargest(nums: number[], k: number): number[] {
  const heap = new Heap<number>((x, y) => x < y);  // min-heap of the k largest so far
  for (const x of nums) {
    if (heap.size < k) heap.push(x);
    else if (x > heap.peek()!) {                    // beats the weakest of the k
      heap.pop();
      heap.push(x);
    }
  }
  const out: number[] = [];
  while (heap.size > 0) out.push(heap.pop()!);      // smallest first: out[0] is the k-th largest
  return out;
}
console.log(kLargest([5, 1, 8, 3, 9, 4], 3)); // [ 5, 8, 9 ]
```

For the k smallest in Python, push `-x` and compare with `-heap[0]`; or, for a one-off call, use `heapq.nsmallest(k, nums)` and `heapq.nlargest(k, nums)`, which take a `key` such as a distance function.

**Merging k sorted lists:**

```python
import heapq

def merge_sorted(lists: list[list[int]]) -> list[int]:
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]   # (value, which list, position)
    heapq.heapify(heap)
    out = []
    while heap:
        value, i, j = heapq.heappop(heap)
        out.append(value)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))       # that list's next item
    return out

print(merge_sorted([[1, 6, 9], [2, 3, 10], [4, 8]]))  # [1, 2, 3, 4, 6, 8, 9, 10]
```

```typescript
function mergeSorted(lists: number[][]): number[] {
  // entries are [value, which list, position]
  const heap = new Heap<[number, number, number]>((x, y) => x[0] < y[0]);
  lists.forEach((lst, i) => { if (lst.length > 0) heap.push([lst[0], i, 0]); });
  const out: number[] = [];
  while (heap.size > 0) {
    const [value, i, j] = heap.pop()!;
    out.push(value);
    if (j + 1 < lists[i].length) heap.push([lists[i][j + 1], i, j + 1]); // that list's next item
  }
  return out;
}
console.log(mergeSorted([[1, 6, 9], [2, 3, 10], [4, 8]]).join(" ")); // 1 2 3 4 6 8 9 10
```

Python also has `heapq.merge(*lists)`, which does the same lazily and returns an iterator.

**A running median:**

```python
import heapq

class RunningMedian:
    def __init__(self):
        self.low = []    # max-heap of the smaller half, stored negated
        self.high = []   # min-heap of the larger half

    def add(self, x: int) -> None:
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))      # low's largest moves up
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))  # low keeps the extra item

    def median(self) -> float:
        if len(self.low) > len(self.high):
            return float(-self.low[0])
        return (-self.low[0] + self.high[0]) / 2

rm = RunningMedian()
for x in [4, 9, 1, 6, 5, 7]:
    rm.add(x)
    print(x, rm.median())   # 4.0, 6.5, 4.0, 5.0, 5.0, 5.5
```

```typescript
class RunningMedian {
  private low = new Heap<number>((x, y) => x > y);  // max-heap of the smaller half
  private high = new Heap<number>((x, y) => x < y); // min-heap of the larger half

  add(x: number): void {
    this.low.push(x);
    this.high.push(this.low.pop()!);                 // low's largest moves up
    if (this.high.size > this.low.size) this.low.push(this.high.pop()!);
  }

  median(): number {
    if (this.low.size > this.high.size) return this.low.peek()!;
    return (this.low.peek()! + this.high.peek()!) / 2;
  }
}
const rm = new RunningMedian();
console.log([4, 9, 1, 6, 5, 7].map((x) => { rm.add(x); return rm.median(); }).join(" ")); // 4 6.5 4 5 5 5.5
```

**Quickselect**, with a random pivot and a three-way split:

```python
import random

def kth_largest(nums: list[int], k: int) -> int:
    target = len(nums) - k                 # its index if nums were sorted ascending
    lo, hi = 0, len(nums) - 1
    while True:
        pivot = nums[random.randint(lo, hi)]
        lt, i, gt = lo, lo, hi             # split nums[lo..hi] into < pivot, == pivot, > pivot
        while i <= gt:
            if nums[i] < pivot:
                nums[lt], nums[i] = nums[i], nums[lt]
                lt += 1
                i += 1
            elif nums[i] > pivot:
                nums[gt], nums[i] = nums[i], nums[gt]
                gt -= 1
            else:
                i += 1
        if target < lt:
            hi = lt - 1                    # among the smaller items
        elif target > gt:
            lo = gt + 1                    # among the bigger items
        else:
            return pivot                   # one of the copies of the pivot

print(kth_largest([5, 1, 8, 3, 9, 4], 3), kth_largest([7] * 10, 4))  # 5 7
```

```typescript
function kthLargest(nums: number[], k: number): number {
  const target = nums.length - k;                   // its index if nums were sorted ascending
  let lo = 0, hi = nums.length - 1;
  for (;;) {
    const pivot = nums[lo + Math.floor(Math.random() * (hi - lo + 1))];
    let lt = lo, i = lo, gt = hi;                    // split into < pivot, == pivot, > pivot
    while (i <= gt) {
      if (nums[i] < pivot) { [nums[lt], nums[i]] = [nums[i], nums[lt]]; lt++; i++; }
      else if (nums[i] > pivot) { [nums[gt], nums[i]] = [nums[i], nums[gt]]; gt--; }
      else i++;
    }
    if (target < lt) hi = lt - 1;                    // among the smaller items
    else if (target > gt) lo = gt + 1;               // among the bigger items
    else return pivot;                               // one of the copies of the pivot
  }
}
console.log(kthLargest([5, 1, 8, 3, 9, 4], 3), kthLargest(new Array(10).fill(7), 4)); // 5 7
```

## Pitfalls

- **The wrong kind of heap for top k.** A max-heap of size k for the k largest throws away the best item each time it pops. Keep the opposite kind, so the top is the one to drop.
- **Letting the heap grow to n.** Pushing everything and popping k times at the end is correct but costs O(n log n) time and O(n) space, and doesn't work on an endless stream. Cap the size at k as you go.
- **Integer division in the median.** In Python, `(a + b) // 2` rounds −1.5 down to −2 and 6.5 down to 6. Use `/ 2`.
- **Pushing straight into the "right" heap.** Comparing `x` with a top to decide where it goes needs care when a heap is empty and when `x` equals a top. Always going through `low`, then moving one top across, avoids every special case.
- **Merging tuples that tie.** `(value, node)` in Python compares the nodes when two values are equal and raises a `TypeError`. Put the list index or a counter second.
- **A fixed pivot or a two-way split in quickselect.** The first item as pivot on sorted input, or many repeated values with a two-way split, makes it O(n²). Pick the pivot at random and split three ways.
- **Confusing "k-th largest" with "k-th largest distinct value".** In 9, 7, 7 the 2nd largest is 7. Read the problem; most count repeats.

## Self-check

1. Why does finding the k largest use a min-heap, and what does its top tell you?
2. You need the 100 largest of 10⁹ numbers read from a file. Compare the cost of sorting with the cost of a heap of size 100.
3. After adding 3, 8 and 1 to the two-heap median structure, what is in each heap, and what is the median?
4. In a k-way merge, why does each heap entry carry the index of its list?
5. When would you choose quickselect over a heap of size k, and when not?

<details>
<summary>Answers</summary>

1. The heap keeps the best k seen so far, and the item to drop when a better one comes is the weakest of them, the smallest. A min-heap puts exactly that item on top, where it can be compared and replaced in O(log k). At the end the top is the k-th largest.
2. Sorting is O(n log n): with n = 10⁹, log n is about 30, and all the numbers must be in memory. The heap is O(n log 100): a heap of 100 is about 7 levels deep, most items lose to the top after one comparison and never enter it, and only 100 numbers are kept in memory while the file is read.
3. `low` holds 1 and 3 (top 3) and `high` holds 8. The count is odd and `low` has the extra item, so the median is 3.
4. After popping the smallest front item you must push the next item from the same list, and the value alone doesn't say which list that was. In Python the index also breaks ties, so tuples never compare the items behind them.
5. Quickselect: one k-th value from an array you have in full and may reorder, where its O(n) average beats O(n log k). A heap: when the data streams in, when the input must stay unchanged, when you need the k items and not just the k-th, or when O(n²) worst cases are not acceptable.

</details>

## Related

- [Heaps and priority queues](heaps-and-priority-queues.md): the heap itself, how push and pop work, and the TypeScript `Heap` class used above.
- [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md): top k most frequent in O(n) with buckets, the other answer to the same question.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): the quicksort partition that quickselect is built on.
- [Linked lists](../07-linked-list/linked-lists.md): merging two sorted lists, and k lists with a heap of nodes.
- [Monotonic deque](../04-sliding-window/monotonic-deque.md): the maximum of a sliding window, where a deque beats a heap.

## References

- [heapq: Heap queue algorithm (Python docs)](https://docs.python.org/3/library/heapq.html): `heapreplace`, `nlargest`, `nsmallest` and `merge`, and the notes on ties and lazy deletion.
- [std::nth_element (cppreference)](https://en.cppreference.com/w/cpp/algorithm/nth_element): a library selection algorithm, linear on average, for the k-th item without a full sort.
- [MIT 6.006 Lecture 8: Binary Heaps](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-8-binary-heaps/): the heap operations the patterns rely on.
