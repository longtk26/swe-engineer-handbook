---
title: 06 Binary Search
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 06 Binary Search

Binary search finds a target in a sorted range in O(log n) by halving it at every step. The same idea works on any yes/no question that flips once, such as 'can I finish at this speed?', so you can search for the answer itself.

![A sorted array 3, 7, 9, 14, 18, 25, 31, 40, 47, 52 searched for 31: each step looks at the middle item, drops the half that can't hold 31, and finds it at index 6 on the fourth look](diagrams/binary-search-steps.drawio.svg)

Each look at the middle rules out half of what is left, so 10 items need at most 4 looks and a million need about 20. The same halving works on any yes/no question whose answers flip from no to yes once.

## Concepts

### Algorithms

| Concept | Status | In one line |
|---|---|---|
| [Binary search](binary-search.md) | 📝 draft | Halve a sorted range each step, and keep the bounds right to avoid off-by-one bugs |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Binary search on the answer](binary-search-on-the-answer.md) | 📝 draft | Search over possible answers when checking one answer is easier than finding it |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Binary Search](https://leetcode.com/problems/binary-search/) | Easy |  | Binary search | Closed range `lo..hi` with `while lo <= hi`: compare the middle, then drop the half that can't hold the target. O(log n) | ⬜ todo |
| 2 | [Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/) | Medium |  | Binary search on a flattened matrix | The rows read as one sorted list of m·n items: binary search positions 0 to m·n − 1, with row = k // n and col = k % n | ⬜ todo |
| 3 | [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) | Medium |  | Binary search on the answer | Search speeds from 1 to the biggest pile; hours at speed k is the sum of ⌈pile / k⌉. Find the smallest speed whose hours fit in h | ⬜ todo |
| 4 | [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) | Medium | ● | Binary search, rotated array | Compare the middle with the right end: if bigger, the minimum is right of mid (lo = mid + 1); else it's mid or left of it (hi = mid) | ⬜ todo |
| 5 | [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) | Medium | ● | Binary search, rotated array | One half around mid is always sorted: find which, check whether the target lies within its first and last values, and search that half or the other | ⬜ todo |
| 6 | [Time Based Key Value Store](https://leetcode.com/problems/time-based-key-value-store/) | Medium |  | Binary search on timestamps | A hash map from key to its (timestamp, value) list, already sorted because sets come in time order; get finds the last timestamp ≤ t with binary search | ⬜ todo |
| 7 | [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) | Hard |  | Binary search on a partition | Binary search how many of the shorter array's items go in the lower half; the cut is right when both left neighbours ≤ both right neighbours. O(log min(m, n)) | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [05 Stack](../05-stack/): last in, first out: matching pairs and the next greater element.

## After this section

- [07 Linked List](../07-linked-list/): nodes joined by pointers: reversal, fast and slow pointers, and LRU caches.
