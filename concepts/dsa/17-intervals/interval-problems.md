---
title: Interval problems
track: dsa
section: 17-intervals
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Interval problems

> **TL;DR:** An interval is a range with a start and an end, like a meeting from 9 to 11. Almost every interval problem starts by **sorting**: by start to merge, insert or check for clashes, by end to keep as many non-overlapping intervals as possible. After the sort, one pass decides how each interval meets the last one kept. To find how many overlap at once (how many meeting rooms), keep a **min-heap of end times** or sweep through +1/−1 events. Sorting makes most of these O(n log n).

## Why it matters

Ranges are everywhere: meetings in a calendar, bookings for a room, time windows in logs, IP address blocks, line numbers in a diff. Comparing every pair of intervals is O(n²). Sorting first puts each interval next to the only ones it can overlap, so one pass is enough. The wording that points to each approach:

| The problem says… | Approach |
|---|---|
| merge, combine, total time covered | Sort by start, extend the last group |
| insert a range into a sorted list of ranges | One pass in three phases, no sort needed |
| fewest to remove, most that fit without clashing | Sort by end, keep greedily |
| can one person attend all, do any two clash | Sort by start, check neighbours |
| how many rooms, most at the same time, peak load | Min-heap of end times, or a sweep line |
| for each query point, the best interval that contains it | Sort the intervals and the queries, keep a heap |

## How it works

### When two intervals overlap

Before any code, settle one question: does an interval include its end point? It decides whether `[3, 7]` and `[7, 9]` overlap.

| Kind | Written | Contains | `[3, 7]` and `[7, 9]` | Typical use |
|---|---|---|---|---|
| Closed | `[a, b]` | every x with a ≤ x ≤ b | overlap at 7 | ranges of numbers, "both ends included" |
| Half-open | `[a, b)` | every x with a ≤ x < b | don't overlap: they only touch | meetings and bookings, where one ends as the next starts |

Two intervals `[a, b]` and `[c, d]` overlap when each one starts before the other ends:

- closed: `a <= d and c <= b`
- half-open: `a < d and c < b`

When they overlap, the shared part is `[max(a, c), min(b, d)]`. The opposite case is easier to picture: for closed intervals they're apart when one ends before the other starts, `b < c or d < a`.

After sorting by start, `a <= c` is already known, so the test shrinks to one comparison: the later interval overlaps the earlier one when `c <= b` (closed) or `c < b` (half-open).

The wording tells you which kind a problem uses. "Merge overlapping intervals" usually merges touching ones too, so it treats them as closed. Meetings are half-open: a room is free again at the moment the meeting in it ends. Read the examples for a pair that only touches; it settles the question.

### Sort first

Sorting by start is what makes one pass enough. Once the intervals are in start order, every later interval starts at or after the current one. So if the next interval starts after the current group ends, no later interval can reach back into that group either: the group is finished and never needs another look. That turns an O(n²) "compare every pair" into O(n log n) for the sort plus O(n) for the pass ([Sorting algorithms](../01-foundations/sorting-algorithms.md)).

Which key to sort by depends on the question:

| Task | Sort by | Why |
|---|---|---|
| Merge, insert, check for clashes, count rooms | Start | Each interval only needs to be compared with the last group |
| Keep the most intervals with no overlap | End | The interval that ends first leaves the most room for the rest |
| Answer queries | Start, and sort the queries too | Both move forward together, like two pointers |

### Merging overlapping intervals

1. Sort by start.
2. Keep a list of merged groups. Take the intervals in order.
3. If the interval starts at or before the end of the last group, it overlaps: extend that group's end to the **larger** of the two ends.
4. Otherwise there's a gap: start a new group with this interval.

![Six intervals sorted by start, [1, 5], [2, 3], [5, 7], [9, 11], [10, 13] and [15, 17], drawn as bars on a number line from 0 to 18, and below them the merged result [1, 7], [9, 13] and [15, 17]](diagrams/merge-intervals.drawio.svg)

`[2, 3]` sits inside `[1, 5]` and leaves the end at 5, `[5, 7]` touches it at 5 and pushes the end to 7, and the gap after 7 starts a new group at 9.

The same pass, step by step, with closed intervals:

| Interval | Last group before | Starts at or before its end? | Groups after |
|---|---|---|---|
| [1, 5] | none | | [1, 5] |
| [2, 3] | [1, 5] | 2 ≤ 5: yes; end stays max(5, 3) = 5 | [1, 5] |
| [5, 7] | [1, 5] | 5 ≤ 5: yes; end becomes 7 | [1, 7] |
| [9, 11] | [1, 7] | 9 > 7: no | [1, 7], [9, 11] |
| [10, 13] | [9, 11] | 10 ≤ 11: yes; end becomes 13 | [1, 7], [9, 13] |
| [15, 17] | [9, 13] | 15 > 13: no | [1, 7], [9, 13], [15, 17] |

Time O(n log n) for the sort and O(n) for the pass. The output takes O(n) space.

### Inserting into a sorted list

When the list is already sorted and has no overlaps, a new interval goes in with one pass and no sort. The list splits into three runs:

1. Intervals that **end before** the new one starts: copy them as they are.
2. Intervals that **start at or before** the new one's end: they overlap it. Absorb each one by widening the new interval to the smaller start and the larger end.
3. Everything after: copy it.

![A sorted list [1, 2], [4, 5], [6, 8], [10, 12], [14, 16] and a new interval [5, 11]; [4, 5], [6, 8] and [10, 12] overlap the new one and are absorbed, so the result is [1, 2], [4, 12], [14, 16]](diagrams/insert-interval.drawio.svg)

Only the middle run changes: the overlapping intervals and the new one collapse into `[4, 12]`, and the runs on each side are copied unchanged.

With closed intervals, "ends before" means `end < new_start`, so `[4, 5]` with the new `[5, 11]` lands in the middle run. That's O(n) time. Binary search can find where the middle run begins in O(log n) ([Binary search](../06-binary-search/binary-search.md)), but building the new list is still O(n), so the plain scan costs the same.

### Keeping the most intervals that don't overlap

"Remove the fewest intervals so the rest don't overlap" is the same as "keep the most". Keep greedily:

1. Sort by **end**.
2. Keep an interval if it starts at or after the end of the last one kept; otherwise skip it.
3. The fewest to remove is n minus the number kept.

Why the end: the interval that finishes first leaves the most time for everything after it. Any best answer can swap its first interval for the one that ends earliest without causing a clash, so taking the earliest end is always safe. That reasoning is an exchange argument ([Greedy algorithms](../16-greedy/greedy-algorithms.md)). Sorting by start fails on a long interval that starts first. With `[1, 6], [2, 3], [3, 5], [5, 8], [7, 9]`:

| Order | Kept | Removed |
|---|---|---|
| By end: [2, 3], [3, 5], [1, 6], [5, 8], [7, 9] | [2, 3], [3, 5], [5, 8] | 2 |
| By start, keeping the first of each clash | [1, 6], [7, 9] | 3 |

These problems usually treat intervals as half-open, so `[2, 3]` and `[3, 5]` don't clash. A version that sorts by start also works if, on a clash, it keeps the interval with the **smaller end** and drops the other. It's the same greedy rule in a different order.

### Do any two overlap?

Sort by start and compare each interval with the one before it. If any interval starts before the previous one ends, two of them clash. Checking neighbours is enough: if some pair overlaps, then the interval right after the earlier one in start order overlaps it too. O(n log n).

### How many overlap at once: rooms

"How many rooms do these meetings need?" asks for the largest number of intervals running at the same moment. Two ways to get it, both O(n log n):

**A min-heap of end times.** Sort by start. The heap holds one end time per room in use, so its top is the room that frees up first ([Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md)).

1. For each meeting, look at the top of the heap. If that room is free by the time the meeting starts (`top <= start`), the meeting takes it: replace the top with the new end.
2. Otherwise every room is busy: push the new end, which opens a room.
3. The heap's size at the end is the number of rooms.

Only the top needs checking: if the room that frees first is still busy, all of them are. The heap never shrinks, because a meeting either replaces an end or adds one, so its final size is the most rooms ever open at once.

**A sweep line.** Turn each meeting into two events: +1 at its start and −1 at its end. Sort the events by time and add them up in order. The running total is how many meetings are on, and its largest value is the answer. When an end and a start fall at the same time, the end must come first, so a meeting that ends at 5 frees its room for one that starts at 5. Sorting `(time, delta)` pairs does that for free, since −1 sorts before +1. A variant sorts the starts and the ends as two separate lists and walks them with [two pointers](../03-two-pointers/two-pointers.md).

![Six meetings, [1, 5], [2, 7], [3, 6], [5, 9], [8, 10] and [9, 12], placed in three rooms on a timeline from 0 to 13, and below them the number of rooms in use for each unit of time, which peaks at 3 from time 3 to 6](diagrams/meeting-rooms.drawio.svg)

`[5, 9]` starts in Room 1 the moment `[1, 5]` ends, and the count row is what the sweep line computes: it peaks at 3, so three rooms are enough.

| Meeting (sorted by start) | Heap of end times before | Top free by the start? | Heap after |
|---|---|---|---|
| [1, 5] | empty | | 5 |
| [2, 7] | 5 | 5 > 2: no | 5, 7 |
| [3, 6] | 5, 7 | 5 > 3: no | 5, 6, 7 |
| [5, 9] | 5, 6, 7 | 5 ≤ 5: yes, reuse | 6, 7, 9 |
| [8, 10] | 6, 7, 9 | 6 ≤ 8: yes, reuse | 7, 9, 10 |
| [9, 12] | 7, 9, 10 | 7 ≤ 9: yes, reuse | 9, 10, 12 |

Three end times are left, so three rooms.

### Answering queries: the smallest interval that contains each point

With many intervals and many query points, checking every interval for every query is O(n · q). Sort both instead, and handle the queries from smallest to largest, remembering each one's original position for the answer:

1. Sort the intervals by start, and the query indexes by the query value.
2. For each query `q`, push every interval that starts at or before `q` into a min-heap keyed by its size, together with its end.
3. Pop from the top while the top interval ends before `q`. It can't contain `q`, and since the queries only grow, it can't contain any later query either, so it's gone for good.
4. The top, if any, is the smallest interval containing `q`. Write its size at the query's original index; with an empty heap the answer is −1.

Each interval is pushed once and popped at most once, so the cost is O(n log n + q log q). The heap may still hold intervals that ended a while ago, deep below the top. That's fine: only the top is read, and a stale interval is removed when it reaches the top. This trick is called lazy deletion.

With intervals `[1, 6], [3, 4], [5, 9]` (sizes 6, 2 and 5, both ends included) and queries `4, 8, 2, 10`:

| Query (sorted) | Pushed | Popped as ended | Top of the heap | Answer |
|---|---|---|---|---|
| 2 | [1, 6] | | size 6 | 6 |
| 4 | [3, 4] | | size 2 | 2 |
| 8 | [5, 9] | [3, 4] ended at 4 | size 5 | 5 |
| 10 | | [5, 9], [1, 6] | empty | −1 |

In the original query order the answer is `[2, 5, 6, -1]`.

### The cost of each task

| Task | Time | Extra space |
|---|---|---|
| Merge overlapping intervals | O(n log n) | O(n) for the output |
| Insert into a sorted list | O(n) | O(n) for the output |
| Keep the most non-overlapping | O(n log n) | O(n) for the sorted copy |
| Check whether any two overlap | O(n log n) | O(n) for the sorted copy |
| Most overlapping at once (rooms) | O(n log n) | O(n) |
| Smallest interval for each of q queries | O(n log n + q log q) | O(n + q) |

The sort costs the most each time. When the input already comes sorted, every pass after it is O(n), or O(n log n) with a heap.

## In practice

The TypeScript versions that need a heap use the `Heap` class from [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md), whose constructor takes a function that says which of two items comes out first.

**Merging** (closed intervals, so touching ones merge):

```python
def merge_overlapping(intervals: list[list[int]]) -> list[list[int]]:
    out = []
    for start, end in sorted(intervals):          # by start, a new list: the input stays as it was
        if out and start <= out[-1][1]:           # overlaps or touches the last group
            out[-1][1] = max(out[-1][1], end)     # max: it may sit inside the group
        else:
            out.append([start, end])              # a gap: start a new group
    return out

print(merge_overlapping([[9, 11], [1, 5], [15, 17], [5, 7], [10, 13], [2, 3]]))
# [[1, 7], [9, 13], [15, 17]]
```

```typescript
function mergeOverlapping(intervals: number[][]): number[][] {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);  // copy, then sort by start
  const out: number[][] = [];
  for (const [start, end] of sorted) {
    const last = out[out.length - 1];
    if (last !== undefined && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);                               // a new array, not the input's
  }
  return out;
}
console.log(JSON.stringify(mergeOverlapping([[9, 11], [1, 5], [15, 17], [5, 7], [10, 13], [2, 3]])));
// [[1,7],[9,13],[15,17]]
```

**Inserting** into a sorted list with no overlaps:

```python
def insert_interval(intervals: list[list[int]], new: list[int]) -> list[list[int]]:
    out, i, n = [], 0, len(intervals)
    start, end = new
    while i < n and intervals[i][1] < start:     # 1. ends before the new one starts
        out.append(intervals[i])
        i += 1
    while i < n and intervals[i][0] <= end:      # 2. overlaps it: absorb
        start = min(start, intervals[i][0])
        end = max(end, intervals[i][1])
        i += 1
    out.append([start, end])
    out.extend(intervals[i:])                    # 3. the rest
    return out

print(insert_interval([[1, 2], [4, 5], [6, 8], [10, 12], [14, 16]], [5, 11]))
# [[1, 2], [4, 12], [14, 16]]
```

```typescript
function insertInterval(intervals: number[][], newInterval: number[]): number[][] {
  const out: number[][] = [];
  let [start, end] = newInterval;
  let i = 0;
  while (i < intervals.length && intervals[i][1] < start) out.push(intervals[i++]);  // 1. before
  while (i < intervals.length && intervals[i][0] <= end) {                            // 2. absorb
    start = Math.min(start, intervals[i][0]);
    end = Math.max(end, intervals[i][1]);
    i++;
  }
  out.push([start, end]);
  return out.concat(intervals.slice(i));                                              // 3. the rest
}
console.log(JSON.stringify(insertInterval([[1, 2], [4, 5], [6, 8], [10, 12], [14, 16]], [5, 11])));
// [[1,2],[4,12],[14,16]]
```

**Keeping the most non-overlapping intervals**, and checking for any clash (half-open, so touching is fine):

```python
def max_non_overlapping(intervals: list[list[int]]) -> int:
    kept, last_end = 0, float("-inf")
    for start, end in sorted(intervals, key=lambda iv: iv[1]):   # by end
        if start >= last_end:                                     # no clash with the last kept
            kept += 1
            last_end = end
    return kept

def has_clash(intervals: list[list[int]]) -> bool:
    ivs = sorted(intervals)
    return any(ivs[i][0] < ivs[i - 1][1] for i in range(1, len(ivs)))

ivs = [[1, 6], [2, 3], [3, 5], [5, 8], [7, 9]]
print(max_non_overlapping(ivs), len(ivs) - max_non_overlapping(ivs))  # 3 2
print(has_clash([[5, 8], [1, 3], [3, 5]]), has_clash(ivs))            # False True
```

```typescript
function maxNonOverlapping(intervals: number[][]): number {
  let kept = 0, lastEnd = -Infinity;
  for (const [start, end] of [...intervals].sort((a, b) => a[1] - b[1])) {  // by end
    if (start >= lastEnd) { kept++; lastEnd = end; }
  }
  return kept;
}

function hasClash(intervals: number[][]): boolean {
  const ivs = [...intervals].sort((a, b) => a[0] - b[0]);
  return ivs.some((iv, i) => i > 0 && iv[0] < ivs[i - 1][1]);
}

const ivs = [[1, 6], [2, 3], [3, 5], [5, 8], [7, 9]];
console.log(maxNonOverlapping(ivs), ivs.length - maxNonOverlapping(ivs)); // 3 2
console.log(hasClash([[5, 8], [1, 3], [3, 5]]), hasClash(ivs));          // false true
```

**Rooms**, with a heap of end times and with a sweep line:

```python
import heapq

def rooms_needed(meetings: list[list[int]]) -> int:
    ends = []                                  # min-heap: one end time per room
    for start, end in sorted(meetings):
        if ends and ends[0] <= start:          # the room that frees first is free by now
            heapq.heapreplace(ends, end)       # reuse it: pop and push in one step
        else:
            heapq.heappush(ends, end)          # every room is busy: open one
    return len(ends)

def rooms_needed_sweep(meetings: list[list[int]]) -> int:
    events = [(s, 1) for s, _ in meetings] + [(e, -1) for _, e in meetings]
    events.sort()                              # at the same time, -1 comes before +1
    in_use = best = 0
    for _, delta in events:
        in_use += delta
        best = max(best, in_use)
    return best

meetings = [[1, 5], [2, 7], [3, 6], [5, 9], [8, 10], [9, 12]]
print(rooms_needed(meetings), rooms_needed_sweep(meetings))  # 3 3
```

```typescript
function roomsNeeded(meetings: number[][]): number {
  const ends = new Heap<number>((x, y) => x < y);               // min-heap of end times
  for (const [start, end] of [...meetings].sort((a, b) => a[0] - b[0])) {
    if (ends.size > 0 && ends.peek()! <= start) ends.pop();     // reuse the room that frees first
    ends.push(end);
  }
  return ends.size;
}

function roomsNeededSweep(meetings: number[][]): number {
  const events: [number, number][] = [];
  for (const [s, e] of meetings) events.push([s, 1], [e, -1]);
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);           // ends before starts at the same time
  let inUse = 0, best = 0;
  for (const [, delta] of events) {
    inUse += delta;
    best = Math.max(best, inUse);
  }
  return best;
}

const meetings = [[1, 5], [2, 7], [3, 6], [5, 9], [8, 10], [9, 12]];
console.log(roomsNeeded(meetings), roomsNeededSweep(meetings)); // 3 3
```

**The smallest interval containing each query** (closed, size = end − start + 1):

```python
import heapq

def smallest_containing(intervals: list[list[int]], queries: list[int]) -> list[int]:
    ivs = sorted(intervals)                                    # by start
    order = sorted(range(len(queries)), key=lambda k: queries[k])
    ans = [-1] * len(queries)
    heap, i = [], 0                                            # (size, end)
    for k in order:                                            # queries from smallest up
        q = queries[k]
        while i < len(ivs) and ivs[i][0] <= q:                 # starts by q: may contain it
            start, end = ivs[i]
            heapq.heappush(heap, (end - start + 1, end))
            i += 1
        while heap and heap[0][1] < q:                         # ended before q: never needed again
            heapq.heappop(heap)
        if heap:
            ans[k] = heap[0][0]                                # written at the query's own index
    return ans

print(smallest_containing([[1, 6], [3, 4], [5, 9]], [4, 8, 2, 10]))  # [2, 5, 6, -1]
```

```typescript
function smallestContaining(intervals: number[][], queries: number[]): number[] {
  const ivs = [...intervals].sort((a, b) => a[0] - b[0]);
  const order = queries.map((_, k) => k).sort((a, b) => queries[a] - queries[b]);
  const ans: number[] = new Array(queries.length).fill(-1);
  const heap = new Heap<[number, number]>((x, y) => x[0] < y[0]);  // [size, end]
  let i = 0;
  for (const k of order) {
    const q = queries[k];
    while (i < ivs.length && ivs[i][0] <= q) {
      heap.push([ivs[i][1] - ivs[i][0] + 1, ivs[i][1]]);
      i++;
    }
    while (heap.size > 0 && heap.peek()![1] < q) heap.pop();
    if (heap.size > 0) ans[k] = heap.peek()![0];
  }
  return ans;
}
console.log(smallestContaining([[1, 6], [3, 4], [5, 9]], [4, 8, 2, 10])); // [ 2, 5, 6, -1 ]
```

## Pitfalls

- **Treating touching intervals the wrong way.** `[3, 7]` and `[7, 9]` overlap when ends are included and don't when they aren't. Using `<` where the problem needs `<=`, or the other way round, passes most tests and fails the ones where two intervals share an end point. Look for such a pair in the examples before writing the test.
- **Setting the merged end to the new end.** `out[-1][1] = end` shrinks the group when the new interval sits inside it: `[1, 10]` then `[2, 3]` would become `[1, 3]`. Take `max`.
- **Comparing with the previous input interval instead of the last group.** After `[1, 10], [2, 3]`, the interval `[4, 5]` doesn't overlap `[2, 3]` but does overlap the group `[1, 10]`. Always compare with the group you're building.
- **Sorting by start to keep the most non-overlapping intervals.** One long interval that starts first blocks many short ones. Sort by end, or on each clash keep the interval with the smaller end.
- **Sorting arrays with the default `sort()` in TypeScript.** Without a comparator, JavaScript sorts by turning the items into strings, so `[10, 12]` comes before `[9, 11]`. Always pass `(a, b) => a[0] - b[0]`.
- **Sorting the caller's list in place.** `list.sort()` in Python and `.sort()` in TypeScript change the input, and merging into its inner lists changes them too. Sort a copy (`sorted(...)`, `[...xs].sort(...)`) and build new pairs for the output, unless changing the input is allowed.
- **Starts before ends at the same time in a sweep line.** A meeting that ends at 5 and one that starts at 5 would count as overlapping, and the answer is one room too many. For half-open intervals, put the −1 events first on a tie.
- **Losing the query order.** After sorting the queries, write each answer back at the query's original index, or the answers come out sorted instead of in the order asked.

## Self-check

1. Do `[4, 8]` and `[8, 10]` overlap? Which answer would a "merge intervals" problem expect, and which would a "meeting rooms" problem expect?
2. When merging intervals sorted by start, why is it enough to compare each interval with the last merged group only?
3. To remove the fewest intervals so the rest don't overlap, why sort by end and not by start? Give a small input where sorting by start goes wrong.
4. In the heap of end times for meeting rooms, why does checking only the top tell you whether a room is free, and why is the heap's final size the answer?
5. In the query problem, an interval is popped from the heap because it ended before the current query. Why can it never be the answer to a later query?

<details>
<summary>Answers</summary>

1. They share the point 8. With both ends included (closed), they overlap, and a merge problem joins them into `[4, 10]`. As meetings (half-open), the first one is over at 8 when the second starts, so they don't clash and one room is enough.
2. Every later interval starts at or after the current one, so if it starts after the last group's end, it can't touch any earlier group, because those ended even sooner. If it does start inside the last group, it belongs to that group. Either way the earlier groups are finished.
3. The interval that ends first leaves the most room for everything after it, and swapping it into any best answer never causes a clash. Sorting by start fails on `[1, 10], [2, 3], [4, 5]`: keeping `[1, 10]` first means removing two intervals, while removing only `[1, 10]` keeps two.
4. The top is the earliest end time among the rooms in use. If that room is still busy at the new start, every other room is busy too. The heap only ever replaces an end or adds one, never shrinks, so its size is the number of rooms ever opened, which is the most meetings running at once.
5. The queries are handled from smallest to largest. An interval that ends before the current query also ends before every later, larger query, so it can't contain any of them.

</details>

## Related

- [Sorting algorithms](../01-foundations/sorting-algorithms.md): the O(n log n) sort that every interval pass starts with, and when sorting first makes a problem easy.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): the min-heap behind the rooms count and the query problem, the TypeScript `Heap` class, and lazy deletion.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): sorting by a key in Python and with a comparator in TypeScript.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): the exchange argument that proves sorting by end time keeps the most intervals.
- [Binary search](../06-binary-search/binary-search.md): finding where a new interval belongs in a sorted list in O(log n).
- [Two pointers](../03-two-pointers/two-pointers.md): walking sorted start times and end times together, the other way to write the sweep line.

## References

- [Greedy Algorithms I (Kleinberg and Tardos, lecture slides)](https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/04GreedyAlgorithmsI.pdf): interval scheduling by earliest finish time and interval partitioning (the rooms problem), with the proofs that both greedy rules are optimal.
- [MIT 6.046 Lecture 1 Notes: Interval Scheduling](https://ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/resources/lecture-1-notes/): why the earliest finish time is the right greedy choice, and the weighted version that needs dynamic programming.
- [Why numbering should start at zero (E. W. Dijkstra, EWD 831)](https://www.cs.utexas.edu/~EWD/transcriptions/EWD08xx/EWD831.html): the case for half-open ranges, where adjacent ranges meet without overlapping.
- [Sorting techniques (Python docs)](https://docs.python.org/3/howto/sorting.html): `sorted` and `list.sort`, key functions, and sorting lists of lists by their first item.
- [Array.prototype.sort() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort): the comparator, and why the default order compares items as strings.
- [heapq: Heap queue algorithm (Python docs)](https://docs.python.org/3/library/heapq.html): `heappush`, `heappop` and `heapreplace`, used for the heap of end times.
- [bisect: Array bisection algorithm (Python docs)](https://docs.python.org/3/library/bisect.html): binary search for the position of a new interval in a sorted list.
