---
title: Hash maps and sets
track: dsa
section: 02-arrays-and-hashing
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Hash maps and sets

> **TL;DR:** A hash map turns a key into a slot number with a hash function, so storing and finding a key takes O(1) on average instead of an O(n) search. A set is a hash map with keys only. Collisions and resizing make the worst case O(n), but well-built maps keep it rare. In interviews, a hash map is the most common way to turn an O(n²) brute force into O(n): remember what you've seen so you never search for it again.

## Why it matters

The most common weak spot in a brute force is a search inside a loop: "for each item, is its partner somewhere in the list?" A hash map answers that in O(1) on average, which removes the inner loop. It costs O(n) extra memory, a trade interviewers usually accept and expect you to mention.

## How it works

### From key to slot

![A hash function sends 'apple' and 'pear' to slot 3; 'pear' finds it taken and is stored in another slot](diagrams/hash-map-lookup.drawio.svg)

Two different keys can land in the same slot; the map must then put the second one somewhere else and still find it later.

1. A **hash function** turns the key into a big integer. Equal keys always give the same number.
2. The map takes that number modulo the table size to get a **slot**, and stores the key and value there.
3. To look a key up, it hashes the key again, goes to the same slot, and compares keys to confirm.

### Collisions

There are far more possible keys than slots, so two keys will sometimes share a slot. Two ways to handle it:

- **Chaining:** each slot holds a small list of entries.
- **Open addressing:** if the slot is taken, try other slots in a fixed probe order until a free one turns up. CPython's `dict` and `set` work this way, with a probe order that depends on all the bits of the hash.

### Load factor and resizing

The fuller the table, the more collisions. So the map grows when it passes a set fullness, its **load factor**: CPython's dict resizes before it is two-thirds full. Growing means rehashing every key into a bigger table, an O(n) step that is rare enough to keep inserts O(1) amortised, like appending to a dynamic array.

### Average and worst case

| Operation | Average | Worst case |
|---|---|---|
| Insert, look up, delete | O(1) | O(n), when many keys share slots |
| Iterate over all keys | O(n) | O(n) |

The worst case needs keys whose hashes collide on purpose. Python adds a random salt to string hashes in each process, so an attacker can't craft such keys ahead of time.

### Which keys are allowed

A key must keep the same hash for its whole life. In Python only **hashable** objects can be keys: numbers, strings and tuples of them, but not lists, sets or dicts (they can change). Use a tuple for a composite key: `seen[(row, col)]`. A JavaScript `Map` accepts any key but compares objects by reference, so two different `[1, 2]` arrays are different keys; use a string such as `"1,2"`.

Python's `dict` and JavaScript's `Map` both iterate in insertion order. A Python `set` has no reliable order.

### The questions a hash map answers

| Question in the brute force | Store | Problems in this section |
|---|---|---|
| Have I seen this before? | a set of values | Contains Duplicate |
| Where did I see it? | value → index | Two Sum |
| How many times? | value → count | Valid Anagram, Top K Frequent Elements |
| Which group does it belong to? | key → list | Group Anagrams |
| Is it already in this row, column or box? | a set per group, or `(group, value)` keys | Valid Sudoku |
| Is its neighbour present? | a set for O(1) membership | Longest Consecutive Sequence |

## In practice

The first repeated character in a string: a set of what's been seen so far.

```python
def first_repeat(s: str) -> str | None:
    seen = set()
    for c in s:
        if c in seen:          # O(1) on average
            return c
        seen.add(c)
    return None

print(first_repeat("interview"))  # i
```

How many pairs add up to a target (counting pairs, not finding one): a map from value to how many times it has appeared so far. Each new number pairs with every earlier copy of its partner.

```typescript
function countPairs(nums: number[], target: number): number {
  const seen = new Map<number, number>();
  let pairs = 0;
  for (const x of nums) {
    pairs += seen.get(target - x) ?? 0;
    seen.set(x, (seen.get(x) ?? 0) + 1);
  }
  return pairs;
}
console.log(countPairs([1, 5, 3, 3, 1], 4)); // 4: (1,3) four ways
```

## Pitfalls

- **A list where a set belongs.** `if x in seen_list` is O(n); with a set it is O(1) on average.
- **Using a JavaScript object `{}` as a map.** Keys become strings, inherited names such as `"constructor"` can already be "present", and integer-like keys iterate in numeric order. Use `Map` and `Set`.
- **Mutable keys.** A list can't be a Python dict key; a `Map` with array keys never finds a new array with the same contents. Use tuples or strings.
- **Adding or removing keys while iterating over a dict.** Python raises `RuntimeError`. Iterate over `list(d)` or build a new dict.
- **Saying "O(1)" without "on average".** The worst case is O(n), and interviewers sometimes ask.

## Self-check

1. What happens, step by step, when you look up a key in a hash map?
2. Two keys land in the same slot. What are the two common ways to handle it, and which one does CPython's dict use?
3. Why can't a Python list be a dict key, and what do you use for a grid cell `(row, col)`?
4. Your brute force has a loop that searches the whole list for `target - x`. What changes with a hash map, in time and in space?

<details>
<summary>Answers</summary>

1. Hash the key to an integer, take it modulo the table size to get a slot, go there, and compare the stored key with yours; on a collision, follow the chain or the probe order until the key or an empty slot is found.
2. Chaining (a list per slot) and open addressing (probe other slots). CPython uses open addressing.
3. A list can change, so its hash could change after it is stored, and the map would lose it. Use a tuple `(row, col)`.
4. Each search becomes an O(1) average lookup, so O(n²) time becomes O(n), at the cost of O(n) extra space for the map.

</details>

## Related

- [Arrays and strings](arrays-and-strings.md): lookup by index, where a hash map gives lookup by key.
- [Frequency counting and bucket sort](frequency-counting-and-bucket-sort.md): hash maps used as counters and for grouping.
- [Prefix sums and products](prefix-sums-and-products.md): a hash map of running sums counts subarrays in O(n).
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): average versus worst case.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `dict`, `set`, `Map` and `Set` side by side.
- [Two pointers](../03-two-pointers/two-pointers.md): finding pairs in sorted data with O(1) extra space instead of a hash map.
- [Consistent hashing](../../system-design/02-building-blocks/consistent-hashing.md): hashing keys to servers across a cluster that changes.
- [Web crawler](../../system-design/03-case-studies/web-crawler.md): "seen" sets and Bloom filters at web scale.
- [Sliding window](../04-sliding-window/sliding-window.md): counts and last-seen positions kept for a moving window.
- [Binary search](../06-binary-search/binary-search.md): O(log n) lookup in sorted data, for when order, ranges or "closest" matter.
- [Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md): detecting a cycle in O(1) space instead of a set of visited nodes.
- [Combining a hash map and a linked list](../07-linked-list/combining-a-hash-map-and-a-linked-list.md): O(1) lookup plus O(1) reordering, as in an LRU cache.
- [Tries](../09-tries/tries.md): a tree of maps, one per letter, for prefix questions a hash set can't answer.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): a value-to-position map that rebuilds a tree from two traversals in O(n).
- [Binary search trees](../08-trees/binary-search-trees.md): ordered lookups in O(log n), the trade-off against a hash map's O(1) without order.
- [Backtracking](../11-backtracking/backtracking.md): sets of used columns, diagonals and cells for O(1) constraint checks.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): a word set for O(1) piece checks when splitting a string.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): the visited set, the distance map and the map from original node to copy.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): a map from each node to its list of neighbours.
- [Bit manipulation](../19-bit-manipulation/bit-manipulation.md): XOR finds a lonely or missing value in O(1) space, where a set needs O(n).
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): a set of seen values for cycle detection, and a map of point counts for squares.

## References

- [dictobject.c (CPython)](https://github.com/python/cpython/blob/main/Objects/dictobject.c): the comments explain open addressing, the probe order and the two-thirds load limit.
- [hashable (Python glossary)](https://docs.python.org/3/glossary.html#term-hashable): which objects can be dict keys and set members, and why.
- [object.\_\_hash\_\_ (Python data model)](https://docs.python.org/3/reference/datamodel.html#object.__hash__): hash randomisation of strings, as protection against crafted inputs.
- [Time complexity of operations on built-in types (Python docs)](https://docs.python.org/3/builtins/time-complexity.html): average and worst-case costs for dict and set.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): key equality, insertion order, and why `Map` beats a plain object.
- [MIT 6.006 Introduction to Algorithms, Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/): the hashing lectures.
