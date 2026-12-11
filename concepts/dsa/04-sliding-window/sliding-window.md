---
title: Sliding window
track: dsa
section: 04-sliding-window
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Sliding window

> **TL;DR:** A window is a contiguous range `[left, right]` of an array or string that you keep up to date as you move along, instead of rebuilding it for every start. A **fixed-size** window adds the new item and removes the one that falls out, O(1) per step. A **variable-size** window grows on the right every step and shrinks on the left while it breaks a rule, so each item enters once and leaves once: O(n) instead of the O(n²) of checking every range. Counts kept in a hash map, or a 26-slot array, say whether the window is valid without rescanning it.

## Why it matters

"Longest substring that…", "shortest subarray whose sum…", "does any window of size k…": the brute force tries every start and every end, which is O(n²) ranges, and often O(n) more to check each one. Most of that work repeats, because two neighbouring ranges share all but one item. A sliding window keeps what the ranges share and only pays for the item that enters and the item that leaves. It is one of the most common patterns in string and array interviews, and the follow-up question is almost always "can you do it in one pass?".

## How it works

### Fixed-size window

When the window always holds exactly `k` items, compute the first window, then move it one step at a time: add `nums[right]` and remove `nums[right - k]`. The sum, the counts or whatever else describes the window is updated in O(1), so all `n − k + 1` windows cost O(n) together instead of O(n · k).

### Variable-size window

When the problem asks for the longest or shortest range that meets a rule, the size changes:

1. Move `right` one step and add `nums[right]` to the window's state (a sum, a count of each character…).
2. While the window breaks the rule, remove `nums[left]` from the state and move `left` one step.
3. Record the answer from the window that's left.

![A window over 2, 3, 1, 6, 1, 1, 2, 1 looking for the longest stretch with a sum of at most 7: the right end moves one step each row, the left end jumps forward when the sum goes over 7, and the longest window found is 1, 1, 2, 1](diagrams/variable-window-sum.drawio.svg)

Each row moves `right` once; `left` only ever moves forward, sometimes several steps in one row (row 3 drops both 2 and 3). The gray items have left the window for good.

Neither pointer ever moves back, so `right` moves n times and `left` moves at most n times in total. The inner `while` loop looks like a nested loop, but over the whole run it does at most n steps: the cost is O(n), not O(n²).

**Where to record the answer** depends on what you want:

| Goal | Shrink while | Record |
|---|---|---|
| Longest valid window | the window is **invalid** | after the loop, once it's valid again |
| Shortest valid window | the window is **valid** | inside the loop, before each shrink |
| Every window of size k | the window has more than k items | once it has exactly k |

### Why it works: the rule must be monotonic

Shrinking from the left is only safe when the rule behaves well as the window changes: if a window breaks the rule, every bigger window that contains it breaks it too. "Sum at most 7" with positive numbers works: adding an item can only raise the sum. "No repeated character" works: a repeat stays a repeat in any bigger window. Then, once `[left, right]` is invalid, no window that starts at `left` and ends later can be valid, so dropping `left` loses nothing.

With **negative numbers**, adding an item can lower the sum, so a window that's too big now might become fine later, and the argument fails. Use [prefix sums](../02-arrays-and-hashing/prefix-sums-and-products.md) with a hash map instead.

### Counts inside the window

Many rules are about which characters the window holds: no repeats, at most k different characters, the same letters as another string. Keep a count per character, in a hash map or, for 26 lowercase letters, an array:

- **Add:** `count[ch] += 1` when `ch` enters on the right.
- **Remove:** `count[ch] -= 1` when it leaves on the left. In a hash map, delete the key when its count reaches 0, so the map's size is the number of **different** characters in the window.
- **Check in O(1):** comparing two 26-slot arrays costs 26 steps, which is fine. For a general alphabet, keep one extra number up to date instead: how many characters have the count they need, or how many are still missing. Change it only when a count crosses the target, and the window is valid when it reaches 0 (or the full number).

### How to spot it

The wording usually has two parts: a **contiguous** range (subarray, substring, consecutive days, a run) and a goal over that range (longest, shortest, maximum sum, contains all of, at most k). If the items needn't be next to each other ("subsequence", "any subset"), a window doesn't apply.

## In practice

**Fixed size: the largest sum of k consecutive items.**

```python
def max_sum_of_k(nums: list[int], k: int) -> int:
    window = sum(nums[:k])                 # the first window
    best = window
    for right in range(k, len(nums)):
        window += nums[right] - nums[right - k]   # one item in, one item out
        best = max(best, window)
    return best

print(max_sum_of_k([2, 1, 5, 1, 3, 2], 3))  # 9
```

```typescript
function maxSumOfK(nums: number[], k: number): number {
  let window = 0;
  for (let i = 0; i < k; i++) window += nums[i];   // the first window
  let best = window;
  for (let right = k; right < nums.length; right++) {
    window += nums[right] - nums[right - k];       // one item in, one item out
    best = Math.max(best, window);
  }
  return best;
}
console.log(maxSumOfK([2, 1, 5, 1, 3, 2], 3)); // 9
```

**Longest: the longest stretch of positive numbers with a sum of at most `limit`.** This is the run in the diagram above.

```python
def longest_at_most(nums: list[int], limit: int) -> int:
    left = total = best = 0
    for right, x in enumerate(nums):
        total += x                      # grow on the right
        while total > limit:            # broken: shrink from the left
            total -= nums[left]
            left += 1
        best = max(best, right - left + 1)   # valid again: record it
    return best

print(longest_at_most([2, 3, 1, 6, 1, 1, 2, 1], 7))  # 4
```

```typescript
function longestAtMost(nums: number[], limit: number): number {
  let left = 0, total = 0, best = 0;
  for (let right = 0; right < nums.length; right++) {
    total += nums[right];                          // grow on the right
    while (total > limit) total -= nums[left++];   // broken: shrink from the left
    best = Math.max(best, right - left + 1);       // valid again: record it
  }
  return best;
}
console.log(longestAtMost([2, 3, 1, 6, 1, 1, 2, 1], 7)); // 4
```

**Shortest: the shortest stretch of positive numbers with a sum of at least `target`.** The answer is recorded inside the loop, because every window the loop sees is valid.

```python
def shortest_at_least(nums: list[int], target: int) -> int:
    left = total = 0
    best = len(nums) + 1
    for right, x in enumerate(nums):
        total += x
        while total >= target:          # valid: record it, then try smaller
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return best if best <= len(nums) else 0

print(shortest_at_least([1, 4, 2, 2, 5, 3], 8))  # 2
```

```typescript
function shortestAtLeast(nums: number[], target: number): number {
  let left = 0, total = 0, best = Infinity;
  for (let right = 0; right < nums.length; right++) {
    total += nums[right];
    while (total >= target) {               // valid: record it, then try smaller
      best = Math.min(best, right - left + 1);
      total -= nums[left++];
    }
  }
  return best === Infinity ? 0 : best;
}
console.log(shortestAtLeast([1, 4, 2, 2, 5, 3], 8)); // 2
```

The answer is `[5, 3]`. Returning 0 when nothing reaches the target is a choice to agree on with the interviewer.

**Counts: the longest substring with at most k different characters.**

```python
def longest_k_distinct(s: str, k: int) -> int:
    count: dict[str, int] = {}
    left = best = 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1
        while len(count) > k:           # too many different characters
            out = s[left]
            count[out] -= 1
            if count[out] == 0:
                del count[out]          # so len(count) stays the number of different ones
            left += 1
        best = max(best, right - left + 1)
    return best

print(longest_k_distinct("abaccbcba", 2))  # 5
```

```typescript
function longestKDistinct(s: string, k: number): number {
  const count = new Map<string, number>();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    count.set(s[right], (count.get(s[right]) ?? 0) + 1);
    while (count.size > k) {                // too many different characters
      const out = s[left++];
      const c = count.get(out)! - 1;
      if (c === 0) count.delete(out);       // so count.size stays the number of different ones
      else count.set(out, c);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
console.log(longestKDistinct("abaccbcba", 2)); // 5
```

The longest one is `"ccbcb"`. All four functions are O(n) time. The first three use O(1) extra space; the last uses O(k) for the map.

## Pitfalls

- **Using a window when numbers can be negative.** The "too big, so shrink" step assumes that adding an item never helps. With negatives it can, and the window gives wrong answers. Prefix sums with a hash map are the usual fix.
- **Recording the answer at the wrong time.** For the longest window, record after shrinking, once the window is valid. For the shortest, record inside the shrink loop, before each shrink.
- **Moving `left` backwards.** When you jump `left` to just after the last place a character was seen, that place may already be outside the window. Take `max(left, last_seen + 1)`, or check that it is at least `left`.
- **Leaving zero counts in the map.** `len(count)` then counts characters that have already left, and the "how many different" check is wrong. Delete the key at 0, or count the non-zero entries yourself.
- **Off by one on the length.** The window `[left, right]` holds `right − left + 1` items.

## Self-check

1. The inner `while` loop sits inside a `for` loop. Why is a variable-size window still O(n)?
2. Why does a window that is too big never need to be checked again with the same `left` and a larger `right`, when all the numbers are positive? What breaks when some are negative?
3. For "the shortest subarray with a sum of at least target", where in the loop do you record the answer, and why there?
4. You keep character counts in a hash map. Why delete a key when its count reaches 0?
5. How do you tell, in O(1) per step, whether a window holds every character of a pattern, including repeats?

<details>
<summary>Answers</summary>

1. `left` only moves forward and never passes `right`, so across the whole run it moves at most n times. Together with the n moves of `right`, that's at most 2n steps.
2. With positive numbers, adding items only raises the sum, so every bigger window that starts at `left` is also too big; `left` can be dropped. With negatives, a later item can lower the sum, so a window that is too big now could become valid, and shrinking would skip it.
3. Inside the shrink loop, before each shrink. Every window the loop sees is valid, and each shrink makes it smaller, so the shortest valid window ending at `right` is the last one recorded before the sum drops below the target.
4. So that the map's size is the number of different characters in the window. A key with count 0 is a character that has left, and it would make the window look like it holds more kinds than it does.
5. Keep the counts the pattern needs, and one number: how many characters are still missing. When a character enters and its count was still below what's needed, the number drops by one; when one leaves and its count falls below what's needed, it rises by one. The window holds everything when the number is 0.

</details>

## Related

- [Monotonic deque](monotonic-deque.md): keeps the maximum or minimum of a sliding window in O(1) per step.
- [Two pointers](../03-two-pointers/two-pointers.md): the same-direction form; a window is two pointers that bound a range.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the counts and last-seen positions kept for the window.
- [Frequency counting and bucket sort](../02-arrays-and-hashing/frequency-counting-and-bucket-sort.md): counting letters in a 26-slot array, and comparing two sets of counts.
- [Prefix sums and products](../02-arrays-and-hashing/prefix-sums-and-products.md): the tool for subarray sums when numbers can be negative.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why a loop inside a loop can still be O(n) when the inner pointer never moves back.

## References

- [collections: deque recipes (Python docs)](https://docs.python.org/3/library/collections.html#deque-recipes): a running average over a fixed-size window with a `deque`, adding the new item and subtracting the old one.
- [itertools recipes (Python docs)](https://docs.python.org/3/library/itertools.html#itertools-recipes): `sliding_window()`, every fixed-size window of an iterable, built on a `deque` with `maxlen`.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): `get`, `set`, `delete` and `size`, used to count the characters in a window.
