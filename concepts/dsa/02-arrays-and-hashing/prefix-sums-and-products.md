---
title: Prefix sums and products
track: dsa
section: 02-arrays-and-hashing
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Prefix sums and products

> **TL;DR:** A prefix sum array stores the running total, `prefix[i]` = the sum of the first `i` items. After one O(n) pass, the sum of any range is a subtraction: `prefix[r + 1] − prefix[l]`, O(1). The same idea with products, run from both ends, gives "the product of everything except me" without division. Combined with a hash map of sums seen so far, prefix sums count subarrays with a given sum in O(n), even with negative numbers.

## Why it matters

Any time a brute force re-adds the same stretch of an array again and again ("the sum of every subarray", "the total between i and j" asked many times), it is doing work a running total could do once. Prefix sums turn O(n) per question into O(1), and O(n²) or O(n³) subarray brute forces into O(n).

## How it works

### Running totals

Use an array one longer than the input, starting with 0, so that the empty prefix has a value and no range needs a special case:

| i | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| `nums[i]` | 3 | 1 | 4 | 1 | 5 | |
| `prefix[i]` (sum of the first i items) | 0 | 3 | 4 | 8 | 9 | 14 |

The sum of `nums[1..3]` (1 + 4 + 1) is `prefix[4] − prefix[1]` = 9 − 3 = 6: everything up to index 3, minus everything before index 1.

### Products from both ends

For "the product of every item except `nums[i]`", split it in two: the product of everything **left** of `i`, times the product of everything **right** of `i`. One pass from the left builds the first, one pass from the right builds the second:

| i | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| `nums[i]` | 2 | 3 | 4 | 5 |
| product left of i | 1 | 2 | 6 | 24 |
| product right of i | 60 | 20 | 5 | 1 |
| left × right | 60 | 40 | 30 | 24 |

Dividing the total product by `nums[i]` looks simpler, but it breaks when the array contains a zero, and problems often forbid division for that reason. The left products can be written straight into the output array and the right products kept in one running variable, so the only extra space is the output itself.

### Prefix sums plus a hash map

"How many subarrays add up to `k`?" A subarray from `i` to `j` adds up to `k` exactly when `prefix[j + 1] − prefix[i] = k`, that is, when an earlier prefix equals `current − k`. So walk once, keep the running sum, and count how many earlier prefixes had the value `current − k` in a hash map. Start the map with `{0: 1}` for the empty prefix. This works with negative numbers, where a sliding window doesn't.

## In practice

Range sums answered in O(1) each after O(n) setup:

```python
from itertools import accumulate

nums = [3, 1, 4, 1, 5]
prefix = [0, *accumulate(nums)]           # [0, 3, 4, 8, 9, 14]

def range_sum(l: int, r: int) -> int:     # sum of nums[l..r], inclusive
    return prefix[r + 1] - prefix[l]

print(range_sum(1, 3), range_sum(0, 4))   # 6 14
```

```typescript
const nums = [3, 1, 4, 1, 5];
const prefix = [0];
for (const x of nums) prefix.push(prefix[prefix.length - 1] + x);
const rangeSum = (l: number, r: number) => prefix[r + 1] - prefix[l];
console.log(rangeSum(1, 3), rangeSum(0, 4)); // 6 14
```

Counting subarrays with sum `k`:

```python
from collections import defaultdict

def count_subarrays(nums: list[int], k: int) -> int:
    seen = defaultdict(int)
    seen[0] = 1                   # the empty prefix
    total = count = 0
    for x in nums:
        total += x
        count += seen[total - k]  # earlier prefixes that leave exactly k
        seen[total] += 1
    return count

print(count_subarrays([1, 2, 3, -2, 2], 3))  # 4
```

```typescript
function countSubarrays(nums: number[], k: number): number {
  const seen = new Map<number, number>([[0, 1]]);   // the empty prefix
  let total = 0, count = 0;
  for (const x of nums) {
    total += x;
    count += seen.get(total - k) ?? 0;
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }
  return count;
}
console.log(countSubarrays([1, 2, 3, -2, 2], 3)); // 4
```

The four subarrays are `[1, 2]`, `[3]`, `[2, 3, -2]` and `[3, -2, 2]`.

## Pitfalls

- **Off-by-one in the ranges.** An array of length n + 1 that starts at 0 makes every range `prefix[r + 1] − prefix[l]`; without the leading 0, ranges that start at index 0 need a special case.
- **Forgetting the empty prefix in the hash map.** Without `{0: 1}`, subarrays that start at index 0 are missed.
- **Reaching for a sliding window with negative numbers.** A window can't know when to shrink if adding an item can lower the sum; prefix sums with a hash map still work.
- **Dividing to exclude an item.** A zero in the array breaks it.
- **Overflow in TypeScript.** Sums and products above 2⁵³ lose precision in `number`. Python integers don't overflow.

## Self-check

1. With `prefix = [0, 3, 4, 8, 9, 14]`, what is the sum of `nums[2..4]`, and how do you get it?
2. Why start the prefix array with a 0?
3. How do you get the product of all items except `nums[i]` without division, and why avoid division?
4. In the subarray count, why does the hash map start with `{0: 1}`?

<details>
<summary>Answers</summary>

1. `prefix[5] − prefix[2]` = 14 − 4 = 10 (4 + 1 + 5).
2. So that the empty prefix has a value: every range, including those starting at index 0, is then `prefix[r + 1] − prefix[l]`.
3. Multiply the product of everything to the left of `i` (one pass from the left) by the product of everything to the right (one pass from the right). Division fails when the array contains a zero.
4. It stands for the empty prefix, with sum 0, so a subarray that starts at index 0 and adds up to `k` is counted when the running total first equals `k`.

</details>

## Related

- [Arrays and strings](arrays-and-strings.md): the arrays prefix sums are built over.
- [Hash maps and sets](hash-maps-and-sets.md): the map of running sums for counting subarrays.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): trading O(n) setup for O(1) questions.
- [Sliding window](../04-sliding-window/sliding-window.md): the one-pass alternative for subarray sums when every number is positive.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): the best subarray product, carrying the largest and smallest product ending here.
- [Kadane's algorithm](../16-greedy/kadanes-algorithm.md): the largest subarray sum, equal to the largest prefix minus the smallest prefix before it.

## References

- [itertools.accumulate (Python docs)](https://docs.python.org/3/library/itertools.html#itertools.accumulate): running totals in one call.
