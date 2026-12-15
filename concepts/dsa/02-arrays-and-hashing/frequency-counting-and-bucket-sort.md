---
title: Frequency counting and bucket sort
track: dsa
section: 02-arrays-and-hashing
group: Pattern
roadmap: https://neetcode.io/roadmap
status: approved
last_reviewed: 2026-12-15
---

# Frequency counting and bucket sort

> **TL;DR:** Many interview problems ask how often each item appears — checking anagrams, grouping matching words, or finding the most common values. Scan the input once to build a count table (a hash map, or a 26-slot array for lowercase letters) in O(n) time instead of recounting inside a loop. To rank items by frequency faster than sorting, place each item into a "bucket" indexed by its count and read from the highest bucket down: O(n), because no count can exceed n.

## The problem

Suppose you have 100,000 product IDs, or a list of words, and need to answer questions about how often each item appears. Do two words use the exact same letters in a different order (like `"listen"` and `"silent"`, called **anagrams**)? Which 3 IDs show up most?

The obvious ways get slow fast. Calling `nums.count(x)` inside a loop scans the whole list for every item — up to 10 billion checks for 100,000 items, or O(n²). Sorting the data first (or sorting `(value, count)` pairs to find the top 3) costs O(n log n), and interviewers usually ask if you can reach O(n).

*How do we count, compare, group, and rank items by frequency in linear time?*

## How it works

Start by counting every item in one pass. From that count table, you can compare two inputs, group matching items under a shared label, or rank items by frequency without sorting.

### 1. Count once

Recounting an item inside a loop repeats the same scan. Walk the input once and add 1 to each value's counter: for `"banana"`, one pass gives `{b: 1, a: 3, n: 2}` in O(n) time.

| Storage | How it works | Space | When to use |
|---|---|---|---|
| **Hash map** (`Counter` / `Map`) | Maps each distinct value to its count | O(n) worst case | Numbers, strings, or any characters |
| **26-slot array** | Maps `'a'`–`'z'` to `0`–`25` via `ord(ch) - ord("a")` | O(1) — fixed size | Lowercase English letters only |

### 2. Compare two inputs by their counts

Sorting two words to check if they are anagrams costs O(n log n). Instead, build each word's count table in O(n) time and compare the tables.

Two strings are anagrams if they have the same length and the same count for every letter. `"tea"` and `"eat"` both give `{a: 1, e: 1, t: 1}`, so they match; `"tab"` has `b: 1` instead of `e: 1`. Comparing two 26-slot arrays always checks 26 slots — O(1) — keeping the whole check O(n).

### 3. Group matching items with a canonical key

Given `["tea", "eat", "tan", "nat", "bat"]`, comparing every pair of words to group anagrams takes O(n²) work.

Instead, map each word to a **canonical key** — a shared label that is identical for every word in a group and different for other groups. Store a hash map from `key -> list of words`, so `"tea"` and `"eat"` land in the same list in one pass.

| Canonical key | Cost per word of length k | Example for `"tea"` and `"eat"` |
|---|---|---|
| **Sorted letters** | O(k log k) | Both become `"aet"` |
| **26 letter counts** | O(k) | `(1, 0, 0, 0, 1, …, 1, …)` tuple (Python) or `"1,0,0,0,1,…"` string (TypeScript) |

### 4. Rank by frequency with bucket sort

Once you have a count table, sorting all `(value, count)` pairs to find the `k` most frequent values costs O(n log n). You can reach O(n) by using the counts themselves as array indexes.

![Counting 4 4 4 6 6 9, putting each value in the bucket of its count, and reading the top two](diagrams/bucket-sort-top-k.drawio.svg)

**In short:** no item can appear more than `n` times in an input of length `n`, so drop each item into the bucket numbered by its count and read from the highest bucket down instead of sorting.

1. **Count (`nums → counts`):** scan `[4, 4, 4, 6, 6, 9]` once to build `{4: 3, 6: 2, 9: 1}` in O(n).
2. **Bucket (`counts → buckets by count`):** make `n + 1` empty lists (buckets `0..6`) and put each value in its count's bucket — `4` in bucket `3`, `6` in `2`, `9` in `1`.
3. **Read from the top (`buckets → k = 2`):** walk buckets from `n` down to `1` and stop after `k` items: bucket `3` gives `4`, bucket `2` gives `6`, returning `[4, 6]`.

Even with a loop over buckets and an inner loop over each bucket's items, step 3 is O(n) total. Each distinct value sits in only one bucket, so the inner loop visits at most `n` items across all buckets combined.

| Way to get the k most frequent | Time | When to use |
|---|---|---|
| Sort all `(value, count)` pairs by count | O(n log n) | Simplest to write first |
| A heap that keeps the k best | O(n log k) | `k` is much smaller than `n`, or the data streams in |
| Buckets indexed by count | O(n) | The follow-up asks for better than O(n log n) |

## In practice

Order the characters of a string from most to least frequent, using buckets. Characters with the same count can appear in any order.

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
  for (let c = s.length; c > 0; c--) {
    for (const ch of buckets[c]) out += ch.repeat(c);
  }
  return out;
}
console.log(byFrequency("banana")); // aaannb
```

The same three steps (count, bucket, read from the top) solve "the k most frequent values" by stopping as soon as you collect `k` items.

Grouping anagrams with a 26-count canonical key, in Python and TypeScript:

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

```typescript
function groupByLetters(words: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const w of words) {
    const counts = new Array<number>(26).fill(0);
    for (const ch of w) counts[ch.charCodeAt(0) - 97]++;
    const key = counts.join(",");       // arrays compare by reference; strings by value
    const list = groups.get(key) ?? [];
    list.push(w);
    groups.set(key, list);
  }
  return [...groups.values()];
}
```

## Pitfalls

- **Calling `count()` in a loop.** `nums.count(x)` for every `x` is O(n²). Count everything once.
- **Sorting the whole map when only the top k are needed.** Fine as a first answer; mention the heap or buckets when asked to improve.
- **Using a list or array as a map key.** Python lists aren't hashable (convert to a `tuple`), and a TypeScript `Map` compares arrays by reference (join into a string).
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
