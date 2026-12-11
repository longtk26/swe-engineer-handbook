---
title: Sorting algorithms
track: dsa
section: 01-foundations
group: Foundations
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Sorting algorithms

> **TL;DR:** Comparison sorts can't beat O(n log n). Merge sort reaches it every time and is stable; quicksort reaches it on average and sorts in place; counting sort beats it when the values fall in a small range. In interviews you almost always call the built-in sort, which is stable and O(n log n), but you need to know what it costs, how to sort by a key, and how merge sort and quicksort work.

## Why it matters

- **Sorting first makes many problems easy.** Once data is sorted, duplicates sit side by side, two pointers can walk in from both ends, binary search works, and overlapping intervals touch. Many medium problems start with "sort, then one pass".
- **It sets the complexity.** Sort-then-scan is O(n log n). When the interviewer asks for O(n), sorting is the step to remove.
- **Merge sort and quicksort are interview topics themselves**: their split-and-combine ideas come back in problems like counting inversions or finding the k-th largest value.

## How it works

### The main sorts

| Sort | Time (average) | Time (worst) | Extra space | Stable | Idea |
|---|---|---|---|---|---|
| Insertion sort | O(n²) | O(n²) | O(1) | yes | Take each item and slide it left into place; fast on nearly sorted data |
| Merge sort | O(n log n) | O(n log n) | O(n) | yes | Split in half, sort each half, merge the two sorted halves |
| Quicksort | O(n log n) | O(n²) | O(log n) stack | no | Pick a pivot, move smaller items left and bigger right, sort each side |
| Heap sort | O(n log n) | O(n log n) | O(1) | no | Build a heap, then remove the largest item n times |
| Counting sort | O(n + k) | O(n + k) | O(k) | yes | Count how many times each value appears, for values in a range of size k |
| Built-in sort (Timsort, Powersort) | O(n log n) | O(n log n) | O(n) | yes | Merge sort that finds and reuses runs that are already sorted |

**Stable** means equal items keep their original order. It matters when you sort by one field after another: sort people by name, then stably by age, and people of the same age stay in name order.

### Merge sort

![Merge sort splits 5 2 4 1 into single items, then merges sorted pairs back up](diagrams/merge-sort.drawio.svg)

Splitting stops at single items, which are already sorted; each merge then combines two sorted lists into one, so the work is O(n) per level and there are log n levels.

```python
def merge_sort(a: list[int]) -> list[int]:
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:      # <= keeps it stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

print(merge_sort([5, 2, 4, 1, 3]))  # [1, 2, 3, 4, 5]
```

```typescript
function mergeSort(a: number[]): number[] {
  if (a.length <= 1) return a;
  const mid = a.length >> 1;
  const left = mergeSort(a.slice(0, mid)), right = mergeSort(a.slice(mid));
  const out: number[] = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  return out.concat(left.slice(i), right.slice(j));
}
console.log(mergeSort([5, 2, 4, 1, 3])); // [ 1, 2, 3, 4, 5 ]
```

### Quicksort

Quicksort picks a **pivot**, rearranges the array so smaller items come before it and bigger ones after it (the **partition** step), and then sorts the two sides. It sorts in place and is fast in practice. Its weak spot: if the pivot is always the smallest or largest item (an already sorted array with the first item as pivot), each partition removes only one item and it becomes O(n²). A random pivot makes that very unlikely. The partition step alone solves "find the k-th largest" in O(n) on average (quickselect).

### Why O(n log n) is the floor

A sort that only compares pairs of items has to tell apart all n! possible orderings, and each comparison at best halves the possibilities, so it needs about log₂(n!) ≈ n log₂ n comparisons. Counting sort escapes the limit because it doesn't compare: it uses the values as indexes, which only works when they are small integers.

```python
def counting_sort(a: list[int], max_value: int) -> list[int]:   # O(n + k)
    counts = [0] * (max_value + 1)
    for x in a:
        counts[x] += 1
    return [v for v, c in enumerate(counts) for _ in range(c)]

print(counting_sort([3, 1, 2, 3, 0], 3))  # [0, 1, 2, 3, 3]
```

## In practice

Call the built-in sort and give it a key. Python's `sorted` returns a new list and `list.sort()` sorts in place; both take a `key` function and are stable. In TypeScript, `arr.sort(cmp)` sorts in place and `arr.toSorted(cmp)` returns a copy; the comparator returns a negative number, zero or a positive number. JavaScript's sort has been stable since ES2019, and V8 (Node, Chrome) uses Timsort.

```python
people = [("Lan", 31), ("An", 25), ("Minh", 31)]
print(sorted(people, key=lambda p: (-p[1], p[0])))  # oldest first, then by name
# [('Lan', 31), ('Minh', 31), ('An', 25)]
```

```typescript
const people: [string, number][] = [["Lan", 31], ["An", 25], ["Minh", 31]];
console.log(people.toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
// [ [ 'Lan', 31 ], [ 'Minh', 31 ], [ 'An', 25 ] ]

console.log([10, 9, 1, 2].sort());                 // [ 1, 10, 2, 9 ]: compared as strings!
console.log([10, 9, 1, 2].sort((a, b) => a - b));  // [ 1, 2, 9, 10 ]
```

## Pitfalls

- **JavaScript's default sort compares strings.** `[10, 9, 1, 2].sort()` gives `[1, 10, 2, 9]`. Always pass `(a, b) => a - b` for numbers.
- **Sorting in place by accident.** `arr.sort()` and `list.sort()` change the original. Use `toSorted()` or `sorted()` when the caller still needs the original order, or when the problem wants indexes from the original array.
- **A comparator that returns a boolean.** `(a, b) => a > b` returns `true` or `false`, not a negative or positive number, so the order is wrong. Return `a - b`.
- **Forgetting the sort in the complexity.** A solution that sorts is at least O(n log n), however fast the pass after it is.
- **Counting sort on a wide range.** Values up to 10⁹ need a 10⁹-entry array. It only pays when the range is small.

## Self-check

1. You need to sort a million records by date, keeping records with the same date in their original order. Which property must the sort have, and does the built-in sort have it?
2. Why can quicksort take O(n²), and how is that usually avoided?
3. When is counting sort faster than O(n log n), and when is it a bad idea?
4. What does `[3, 20, 100].sort()` return in JavaScript, and why?

<details>
<summary>Answers</summary>

1. It must be stable. Python's sort and JavaScript's sort (since ES2019) are both stable.
2. When the pivot is always the smallest or largest item, each partition removes only one item, giving n levels of O(n) work. Choosing a random pivot (or the median of three items) makes that very unlikely.
3. When the values are integers in a small range k, it runs in O(n + k). It's a bad idea when k is huge compared with n, or when the values aren't small integers.
4. `[100, 20, 3]`: without a comparator, the items are compared as strings, and `"100" < "20" < "3"`.

</details>

## Related

- [Big-O: time and space complexity](big-o-time-and-space-complexity.md): what O(n log n) means next to O(n) and O(n²).
- [Recursion and the call stack](recursion-and-the-call-stack.md): merge sort and quicksort are recursive.
- [Python and TypeScript for coding interviews](python-and-typescript-for-coding-interviews.md): sorting by key or comparator in each language.
- [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md): bucket sort by frequency, a cousin of counting sort.
- [Two pointers](../03-two-pointers/two-pointers.md): sorting first so that two pointers can find pairs and triples.
- [Monotonic stack](../05-stack/monotonic-stack.md): sorting cars by position first so a stack can group them into fleets.
- [Binary search](../06-binary-search/binary-search.md): what sorted data makes possible: O(log n) search and lower and upper bounds.
- [Linked lists](../07-linked-list/linked-lists.md): the merge loop on linked lists, and merging k sorted lists.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): the heap behind heap sort, and building one in O(n).
- [Top k and two heaps](../10-heap-priority-queue/top-k-and-two-heaps.md): quickselect, the partition step used to find the k-th largest in O(n) on average.
- [Subsets, combinations and permutations](../11-backtracking/subsets-combinations-and-permutations.md): sorting first so repeated values can be skipped.
- [Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md): Kruskal starts by sorting the edges by weight.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): most greedy algorithms sort first, by a key that makes the local choice safe.
- [Interval problems](../17-intervals/interval-problems.md): sorting by start or end first, so one pass can merge, insert or count overlaps.

## References

- [Sorting techniques (Python docs)](https://docs.python.org/3/howto/sorting.html): `sorted`, `list.sort`, key functions and the stability guarantee.
- [listsort.txt (CPython)](https://github.com/python/cpython/blob/main/Objects/listsort.txt): how Python's list sort works (timsort, now with the powersort merge strategy).
- [Array.prototype.sort() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort): the comparator, the default string order, and stability since ES2019.
- [Array.prototype.toSorted() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted): the copying version of `sort()`.
- [Getting things sorted in V8](https://v8.dev/blog/array-sort): why V8 switched to Timsort in V8 7.0.
