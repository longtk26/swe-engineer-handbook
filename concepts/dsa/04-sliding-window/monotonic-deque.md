---
title: Monotonic deque
track: dsa
section: 04-sliding-window
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Monotonic deque

> **TL;DR:** A deque (double-ended queue: add and remove at both ends in O(1)) that holds indexes whose values only fall from front to back. The front is then the maximum of the current window. When a new item arrives, pop every smaller value off the back, since none of them can be a maximum again; when the front's index leaves the window, pop it off the front. Each index is pushed once and popped at most once, so the maximum of every window costs O(n) in total. Keep the values rising instead to get the minimum.

## Why it matters

A plain [sliding window](sliding-window.md) keeps a sum or counts up to date in O(1), because adding and removing an item is easy to undo. A maximum isn't: when the biggest item leaves, you don't know the next biggest without looking again. Rescanning each window costs O(n · k), and a heap costs O(n log n). The monotonic deque gives the maximum or minimum of every window in O(n) and O(k) space. It shows up in "maximum of each window", "longest subarray where max − min is at most a limit", and in dynamic programming where each step needs the best value among the last k states.

## How it works

### Why smaller items can be thrown away

Look at the window maximum. Say a new value `x` arrives at index `i`, and an older item in the window has a value `v ≤ x`. That older item leaves the window **before** `x` does, and while both are inside, `x` is at least as big. So the older item can never be the maximum of any later window: it is useless, and can be dropped right away.

Dropping every useless item leaves a list whose values fall from front to back (each one is bigger than everything that came after it). The biggest, at the front, is the window's maximum.

### The steps for each new index `i`

1. **Expire:** if the front index is outside the window (`front ≤ i − k`), pop it from the front.
2. **Clean up:** while the value at the back is `≤ nums[i]`, pop it from the back.
3. **Push** `i` on the back.
4. **Read:** once the first window is full (`i ≥ k − 1`), `nums[front]` is the window's maximum.

![A monotonic deque over 1, 3, 2, 5, 4, 2, 1 with windows of 3: each row shows the window, the deque after the step, and the maximum read from the front](diagrams/monotonic-deque-window-max.drawio.svg)

Notice that the deque's values always fall from front to back, that 5 empties the deque of the smaller 2 and 3 when it arrives, and that 5 itself leaves from the front only when its index drops out of the window.

The deque stores **indexes**, not values. The index tells you when an item has left the window, and it keeps equal values apart.

### Why it's O(n)

The clean-up loop can pop many items in one step, but every index is pushed exactly once and popped at most once over the whole run. That's at most 2n pushes and pops in total, so O(n) time, even though one step can be slow. The deque never holds more than k indexes, so the extra space is O(k).

### Minimum, and other uses

| Want | Values in the deque | Pop from the back while |
|---|---|---|
| Window maximum | fall from front to back | back value ≤ new value |
| Window minimum | rise from front to back | back value ≥ new value |

Two deques at once, one for the maximum and one for the minimum, answer "the longest window whose max − min is at most a limit": a variable-size window that shrinks while the two fronts are too far apart.

| Way to get each window's maximum | Time | Space |
|---|---|---|
| Scan each window | O(n · k) | O(1) |
| A heap of (value, index), dropping old tops lazily | O(n log n) | O(n) |
| Monotonic deque | O(n) | O(k) |

## In practice

**The minimum of every window of size k.** The maximum is the same code with `>=` turned into `<=`.

```python
from collections import deque

def window_min(nums: list[int], k: int) -> list[int]:
    dq: deque[int] = deque()   # indexes; their values rise from front to back
    out = []
    for i, x in enumerate(nums):
        if dq and dq[0] <= i - k:          # the front has left the window
            dq.popleft()
        while dq and nums[dq[-1]] >= x:    # x is smaller and stays longer: drop them
            dq.pop()
        dq.append(i)
        if i >= k - 1:                     # the first full window ends at k - 1
            out.append(nums[dq[0]])
    return out

print(window_min([4, 2, 5, 3, 6, 1, 7], 3))  # [2, 2, 3, 1, 1]
```

TypeScript has no deque. Items only join at the back, so an array with a `head` index is enough: popping the front moves `head` forward, and popping the back is `pop()`. Don't use `shift()`, which moves every remaining item down and costs O(n).

```typescript
function windowMin(nums: number[], k: number): number[] {
  const dq: number[] = [];   // indexes; dq[head..] is the deque, values rising
  let head = 0;
  const out: number[] = [];
  for (let i = 0; i < nums.length; i++) {
    if (head < dq.length && dq[head] <= i - k) head++;              // front left the window
    while (dq.length > head && nums[dq[dq.length - 1]] >= nums[i]) dq.pop();
    dq.push(i);
    if (i >= k - 1) out.push(nums[dq[head]]);
  }
  return out;
}
console.log(windowMin([4, 2, 5, 3, 6, 1, 7], 3).join(", ")); // 2, 2, 3, 1, 1
```

**Two deques: the longest stretch whose largest and smallest values differ by at most `limit`.**

```python
from collections import deque

def longest_within(nums: list[int], limit: int) -> int:
    hi: deque[int] = deque()   # values fall from front to back: front is the max
    lo: deque[int] = deque()   # values rise from front to back: front is the min
    left = best = 0
    for right, x in enumerate(nums):
        while hi and nums[hi[-1]] <= x:
            hi.pop()
        hi.append(right)
        while lo and nums[lo[-1]] >= x:
            lo.pop()
        lo.append(right)
        while nums[hi[0]] - nums[lo[0]] > limit:   # shrink until max - min fits
            left += 1
            if hi[0] < left:
                hi.popleft()
            if lo[0] < left:
                lo.popleft()
        best = max(best, right - left + 1)
    return best

print(longest_within([5, 8, 6, 2, 3, 4, 9], 2))  # 3
```

The answer is `[2, 3, 4]`. Here the window has no fixed size, so an index expires when it falls behind `left` rather than behind `i − k`.

## Pitfalls

- **Storing values instead of indexes.** Without the index you can't tell when the front has left the window, and with repeated values you can't tell which copy left.
- **Reading the answer before the first window is full.** Start recording at `i = k − 1`, which gives `n − k + 1` results.
- **Popping the front with `shift()` in JavaScript or `list.pop(0)` in Python.** Both are O(n), which turns the whole run into O(n · k). Use `collections.deque`, or an array with a head index.
- **Keeping the wrong order.** For a maximum, the values must fall from front to back; popping while the back is bigger gives a deque whose front is the minimum.

## Self-check

1. A new value 9 arrives, and the deque (for the maximum) holds values 12, 7, 4 from front to back. What happens, and why is it safe?
2. The clean-up loop can pop many items in one step. Why is the total still O(n)?
3. Why must the deque hold indexes rather than values?
4. Which order do the values keep for the window minimum, and what is the pop condition?
5. A heap also gives the maximum. Why is the deque faster here?

<details>
<summary>Answers</summary>

1. 4 and 7 are popped from the back, because each is smaller than 9 and will leave the window before 9 does: they can never be a maximum again. 12 stays, since it's bigger. The deque becomes 12, 9.
2. Each index is pushed once and popped at most once over the whole run, so all the pops together are at most n. That's amortised O(1) per step.
3. The index says when an item has left the window (`index ≤ i − k`). Two equal values are different items with different exit times, which only their indexes tell apart.
4. Rising from front to back, so the front is the smallest. Pop from the back while the back value is ≥ the new value.
5. A heap can't remove an item from the middle cheaply, so old items stay until they reach the top, and each push and pop costs O(log n). The deque drops useless items for good and does O(1) work per index on average.

</details>

## Related

- [Sliding window](sliding-window.md): the windows whose maximum or minimum the deque tracks.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `collections.deque` in Python, and a queue with a head index in TypeScript.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): amortised cost, when one step can be slow but the total stays O(n).
- [Monotonic stack](../05-stack/monotonic-stack.md): the same keep-it-in-order idea with one open end, for next greater and next smaller.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): the heap alternative for window maximums, and lazy deletion.
- [Top k and two heaps](../10-heap-priority-queue/top-k-and-two-heaps.md): top k and running medians, where a heap fits and a deque doesn't.

## References

- [collections.deque (Python docs)](https://docs.python.org/3/library/collections.html#collections.deque): appends and pops at both ends in O(1), and indexing that slows down towards the middle.
- [Array.prototype.shift() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/shift): removing the first item moves every other item down by one.
