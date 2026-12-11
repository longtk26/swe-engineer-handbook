---
title: Frequency counting and bucket sort
track: dsa
section: 02-arrays-and-hashing
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Frequency counting and bucket sort

> **TL;DR:** Count how often each value appears, in a hash map or, for a small alphabet, a fixed array of counters. Equal counts mean the same multiset (anagrams); a canonical key such as the sorted letters or the tuple of counts groups items that are equal up to order. To rank values by frequency, put each value into the bucket of its count and read the buckets from the top: O(n), because no count can exceed n.

## Why it matters

"How many times does each thing appear?" sits under a large family of problems: anagrams, the most common items, the first unique character, whether one string can be built from another's letters. Counting in one O(n) pass replaces nested loops and repeated `count()` calls, and bucket sort turns "sort by frequency" from O(n log n) into O(n), which is the usual follow-up question.

## How it works

### Count once

Walk the input once and add one to the value's counter: `Counter(items)` in Python, or `m.set(x, (m.get(x) ?? 0) + 1)` in TypeScript. For lowercase English letters, a 26-slot array indexed by `ord(c) - ord("a")` does the same in O(1) space, since its size doesn't grow with the input.

### Compare counts

Two strings are anagrams exactly when they have the same length and the same count for every letter. Comparing two 26-slot arrays is O(26) = O(1); building them is O(n). Sorting both strings and comparing also works, but costs O(n log n).

### Group by a canonical key

To group items that are "the same up to order", map each one to a **canonical key** that is equal for all members of a group, then collect the items in a hash map from key to list:

| Key | Cost per word of length k | Example for `"tea"` |
|---|---|---|
| The sorted letters | O(k log k) | `"aet"` |
| The 26 letter counts | O(k) | `(1, 0, 0, 0, 1, …, 1, …)` as a tuple in Python, or `"1,0,0,0,1,…"` as a string in TypeScript |

### Bucket sort by frequency

![Counting 4 4 4 6 6 9, putting each value in the bucket of its count, and reading the top two](diagrams/bucket-sort-top-k.drawio.svg)

Counts run from 1 to n, so an array of n + 1 buckets has a place for every possible count, and reading it from the end visits values from most to least frequent.

| Way to get the k most frequent | Time | When |
|---|---|---|
| Sort all (value, count) pairs by count | O(n log n) | Simplest to write |
| A heap that keeps the k best | O(n log k) | k is much smaller than n, or the data streams in |
| Buckets indexed by count | O(n) | The follow-up asks for better than O(n log n) |

## In practice

Order the characters of a string from most to least frequent, using buckets. Characters with the same count can come in any order.

```python
from collections import Counter

def by_frequency(s: str) -> str:
    counts = Counter(s)
    buckets = [[] for _ in range(len(s) + 1)]   # buckets[c] = chars seen c times
    for ch, c in counts.items():
        buckets[c].append(ch)
    out = []
    for c in range(len(s), 0, -1):              # highest count first
        for ch in buckets[c]:
            out.append(ch * c)
    return "".join(out)

print(by_frequency("banana"))  # aaannb
```

```typescript
function byFrequency(s: string): string {
  const counts = new Map<string, number>();
  for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  const buckets: string[][] = Array.from({ length: s.length + 1 }, () => []);
  for (const [ch, c] of counts) buckets[c].push(ch);
  let out = "";
  for (let c = s.length; c > 0; c--) for (const ch of buckets[c]) out += ch.repeat(c);
  return out;
}
console.log(byFrequency("banana")); // aaannb
```

The same three steps (count, bucket, read from the top) solve "the k most frequent values" by stopping after k values.

Grouping with a count key, in Python:

```python
from collections import defaultdict

def group_by_letters(words: list[str]) -> list[list[str]]:
    groups = defaultdict(list)
    for w in words:
        key = [0] * 26
        for ch in w:
            key[ord(ch) - ord("a")] += 1
        groups[tuple(key)].append(w)    # a list can't be a key; a tuple can
    return list(groups.values())

print(group_by_letters(["tea", "eat", "tan", "nat", "bat"]))
# [['tea', 'eat'], ['tan', 'nat'], ['bat']]
```

## Pitfalls

- **Calling `count()` in a loop.** `nums.count(x)` for every `x` is O(n²). Count everything once.
- **Sorting the whole map when only the top k are needed.** Fine as a first answer; mention the heap or buckets when asked to improve.
- **Using a list as the group key in Python.** Lists aren't hashable; convert to a tuple or a string.
- **Forgetting ties.** If two values share a count at the cut-off, check whether the problem guarantees a unique answer or accepts any.
- **Counting with a plain object in TypeScript.** Integer-like keys come back in numeric order, not insertion order, and inherited keys can get in the way. Use `Map`.

## Self-check

1. Why is a 26-slot array O(1) space while a hash map of characters can be O(n)?
2. What is a canonical key, and what are two choices for anagrams? Which is faster for long words?
3. Why can bucket sort by frequency run in O(n), when sorting needs O(n log n)?
4. You need the 10 most common words in a stream of a billion words. Buckets, a full sort, or a heap?

<details>
<summary>Answers</summary>

1. The array has 26 slots however long the input is. A hash map gets one entry per distinct character, which grows with the input when the alphabet isn't fixed.
2. A value that is the same for every member of a group, used as a hash map key. The sorted letters (O(k log k) per word) or the tuple of 26 counts (O(k) per word); the counts are faster for long words.
3. The counts are integers between 1 and n, so they can be used directly as indexes into n + 1 buckets: no comparisons between items are needed.
4. A heap of size 10 over the counts: O(n log 10). It needs only the counts map plus 10 entries; buckets need an array as long as the largest count, and a full sort does far more work than needed.

</details>

## Related

- [Hash maps and sets](hash-maps-and-sets.md): the counters and the grouping map.
- [Arrays and strings](arrays-and-strings.md): letters as array indexes.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): counting sort, and why O(n log n) is the limit for comparison sorts.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `Counter`, `defaultdict`, `heapq` and their TypeScript equivalents.
- [Sliding window](../04-sliding-window/sliding-window.md): letter counts updated as one letter enters and one leaves a window.
- [Top k and two heaps](../10-heap-priority-queue/top-k-and-two-heaps.md): the heap of size k, the O(n log k) answer to top k.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): how the heap behind heapq.nlargest works.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): counts in a hash map, used to form runs of consecutive values from the smallest card up.

## References

- [collections (Python docs)](https://docs.python.org/3/library/collections.html): `Counter`, `most_common` and `defaultdict`.
- [heapq (Python docs)](https://docs.python.org/3/library/heapq.html): `nlargest` for the k largest items with a key.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): counting with a `Map`, and how it differs from a plain object.
