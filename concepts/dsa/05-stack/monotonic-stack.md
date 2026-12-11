---
title: Monotonic stack
track: dsa
section: 05-stack
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Monotonic stack

> **TL;DR:** A monotonic stack keeps its items in sorted order, always increasing or always decreasing from bottom to top. Before pushing a new item, you pop every item it "beats", and each popped item has just found its answer: the new item is its next greater (or next smaller) element. Every item is pushed once and popped at most once, so finding the next greater element of all n items takes O(n) instead of O(n²). Store indexes, not values, to get distances and widths too.

## Why it matters

"For each item, find the first item to its right that is bigger" has an obvious O(n²) answer: scan right from every item. With 10⁵ items that's 10¹⁰ steps, far too slow. The monotonic stack does it in one pass. It is the pattern behind "how many days until a warmer day", "the next taller building", stock spans, and the largest rectangle in a histogram. The tell in the wording is **next** or **previous**, combined with **greater**, **smaller**, **warmer** or **taller**, asked for every item.

## How it works

### Items wait on the stack until their answer arrives

Walk the array from left to right. The stack holds the items that are still waiting for something bigger to come. For each new item `x`:

1. While the item on top is smaller than `x`, pop it. Its next greater element is `x`.
2. Push `x`. It now waits too.
3. When the walk ends, whatever is still on the stack never found a bigger item. Its answer is the default, such as −1 or 0.

Step 1 keeps the stack **decreasing** from bottom to top. If a smaller item sat under a bigger one, the bigger one would have popped it when it arrived.

![Next greater element of 4, 2, 1, 3, 6: 4, 2 and 1 are pushed; 3 pops 1 and 2, giving both the answer 3; 6 pops 3 and 4; 6 is left with no answer](diagrams/monotonic-stack-next-greater.drawio.svg)

An item leaves the stack at the exact moment its answer arrives, and the stack is always in decreasing order, so the top is always the item most likely to be beaten next.

### Why it's O(n)

The `while` loop inside the `for` loop looks like O(n²), but count the operations differently: every index is pushed exactly once and popped at most once over the whole run. So all the pops together are at most n, and the total work is O(n), even if one step pops many items. This is an amortised argument, like appending to a dynamic array ([Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md)). The stack itself uses O(n) space in the worst case, a strictly decreasing input that never pops.

### Four questions, one shape

Which order the stack keeps, and when you read the answer, depend on the question:

| Question, for each item x | Keep the stack | Pop while the top is | Where the answer comes from |
|---|---|---|---|
| Next greater | decreasing | smaller than x | x is the answer for each item it pops |
| Next smaller | increasing | greater than x | x is the answer for each item it pops |
| Previous greater | decreasing | smaller than or equal to x | the top left after popping, before pushing x |
| Previous smaller | increasing | greater than or equal to x | the top left after popping, before pushing x |

The "next" questions are answered for the **popped** items; the "previous" questions are answered for the **new** item. One pass can find both sides of an item: when `x` pops item `j` from an increasing stack, `x` is `j`'s next smaller item, and the item left on top is the nearest item on `j`'s left that isn't bigger than it. The histogram below uses exactly this.

**Equal values.** Decide whether "greater" means strictly greater. Popping while the top is `< x` leaves equal items waiting, so `[70, 70, 71]` gives both 70s the answer 71. Popping while `<= x` would give the first 70 the second 70 as its "greater" item.

**Indexes, not values.** Push the index `i` and read the value as `nums[i]`. An index gives the value, the distance (`i - j` days to wait) and the width of a range; a value alone gives only the value.

### Histogram areas

The largest rectangle in a histogram uses both boundaries at once. For a bar of height `h`, the widest rectangle of height `h` spreads left until the previous shorter bar and right until the next shorter bar. An increasing stack finds both: when bar `j` is popped by a shorter bar at index `i`, then `i` is its right boundary, and the new top of the stack is its left boundary (or there is none, and the rectangle reaches the start). So:

- width = `i − top − 1`, or `i` when the stack is empty;
- area = `heights[j] × width`.

Bars still on the stack at the end never met a shorter bar on their right; pushing one extra bar of height 0 at the end pops all of them. For heights `[2, 5, 4, 1]`:

| i | Height | Pops | Rectangle of the popped bar | Stack after (indexes) |
|---|---|---|---|---|
| 0 | 2 | | | 0 |
| 1 | 5 | | | 0, 1 |
| 2 | 4 | bar 1 (5) | from 1 to 1: 5 × 1 = 5 | 0, 2 |
| 3 | 1 | bar 2 (4) | from 1 to 2: 4 × 2 = **8** | 0 |
| | | bar 0 (2) | from 0 to 2: 2 × 3 = 6 | 3 |
| 4 | 0 (extra) | bar 3 (1) | from 0 to 3: 1 × 4 = 4 | 4 |

The largest is 8: height 4 across the bars 5 and 4. Note that bar 2's rectangle starts at index 1, after the new top (bar 0), not at bar 2 itself: bar 1 was taller and was popped earlier, but the rectangle still covers it.

### Sorting first

Sometimes the order that matters isn't the input order. Cars driving towards a target can't pass each other, so what matters is their order **on the road**. Sort them by position from the front, work out each car's arrival time on its own, and walk from the front: a car that would arrive no later than the group ahead catches it and joins it; a car that would arrive later starts a new group. The arrival times of the groups form an increasing stack, and only the top is ever compared.

## In practice

**Next greater element**, the template. Each answer is written when its index is popped; indexes left at the end keep −1:

```python
def next_greater(nums: list[int]) -> list[int]:
    ans = [-1] * len(nums)
    stack = []                                   # indexes, values decreasing
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            ans[stack.pop()] = x                 # x is the first bigger item
        stack.append(i)
    return ans

print(next_greater([4, 2, 1, 3, 6]))  # [6, 3, 3, 6, -1]
```

```typescript
function nextGreater(nums: number[]): number[] {
  const ans = new Array<number>(nums.length).fill(-1);
  const stack: number[] = [];                    // indexes, values decreasing
  nums.forEach((x, i) => {
    while (stack.length > 0 && nums[stack[stack.length - 1]] < x) {
      ans[stack.pop()!] = x;                     // x is the first bigger item
    }
    stack.push(i);
  });
  return ans;
}
console.log(nextGreater([4, 2, 1, 3, 6]).join(", ")); // 6, 3, 3, 6, -1
```

To get the distance instead of the value, write `i - j` for the popped index `j` instead of `x`.

**Previous smaller element.** Here the answer belongs to the new item: after popping everything greater than or equal to `x`, the top (if any) is the nearest smaller item on the left:

```python
def previous_smaller(nums: list[int]) -> list[int]:
    ans = []
    stack = []                                   # values increasing
    for x in nums:
        while stack and stack[-1] >= x:
            stack.pop()                          # can't be the answer for x or anything after it
        ans.append(stack[-1] if stack else -1)
        stack.append(x)
    return ans

print(previous_smaller([3, 7, 5, 5, 1, 4]))  # [-1, 3, 3, 3, -1, 1]
```

```typescript
function previousSmaller(nums: number[]): number[] {
  const ans: number[] = [];
  const stack: number[] = [];                    // values increasing
  for (const x of nums) {
    while (stack.length > 0 && stack[stack.length - 1] >= x) stack.pop();
    ans.push(stack.length > 0 ? stack[stack.length - 1] : -1);
    stack.push(x);
  }
  return ans;
}
console.log(previousSmaller([3, 7, 5, 5, 1, 4]).join(", ")); // -1, 3, 3, 3, -1, 1
```

A popped item is safe to drop for good: `x` is smaller than or equal to it and closer to everything that comes later, so it will always be the better answer. This version stores values because only values are asked for; store indexes when you need positions.

## Pitfalls

- **Storing values when the answer is a distance or a width.** You can't get `i - j` back from a value. Store indexes.
- **Getting equal values wrong.** `<` and `<=` in the pop condition give different answers on repeated values. Decide whether the problem says "greater" or "greater or equal", and test with a repeat, such as `[70, 70, 71]`.
- **Forgetting what's left on the stack.** Items still on the stack at the end never found an answer. Fill the default up front, or, in the histogram, push a final bar of height 0 so every bar gets popped and measured.
- **Measuring a popped bar's width from the wrong place.** The left edge is just after the new top of the stack, not just after the popped bar: taller bars that were popped earlier still belong to its rectangle.
- **Calling it O(n²) in the interview.** Explain the count: each index is pushed once and popped at most once.

## Self-check

1. The loop has a `while` inside a `for`. Why is the total time still O(n)?
2. To find the next **smaller** element, which order does the stack keep, and which items does `x` pop?
3. In "days until a warmer day", the temperatures are `[70, 70, 71]`. What goes wrong if you pop while the top is less than or equal to `x`?
4. In the histogram, bar `j` is popped by a shorter bar at index `i`. Why does its rectangle start just after the new top of the stack?

<details>
<summary>Answers</summary>

1. Every index is pushed once and popped at most once during the whole run, so all the `while` iterations together pop at most n items. The total work is O(n), however the pops are spread across steps.
2. Increasing from bottom to top. `x` pops every item greater than `x`, and `x` is the next smaller element for each of them.
3. The second 70 would pop the first one, so the first day's answer would be 1 day, but 70 isn't warmer than 70. The right answers are 2, 1 and 0: pop only while the top is strictly cooler.
4. The stack is increasing, so the new top is the nearest bar to the left that is shorter than bar `j`: the rectangle can't extend past it. Every bar between the new top and `j` was taller than `j` (that's why it was popped earlier), so the rectangle of height `heights[j]` covers them too.

</details>

## Related

- [Stacks](stacks.md): push, pop and the other stack basics this pattern builds on.
- [Two pointers](../03-two-pointers/two-pointers.md): Trapping Rain Water, solved there with two pointers, also has a monotonic stack solution that fills water layer by layer.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): amortised cost, the argument behind O(n).
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): sorting first when the order that matters isn't the input order.
- [Monotonic deque](../04-sliding-window/monotonic-deque.md): the same idea with both ends open, for maximums over a moving window.

## References

- [Using lists as stacks (Python tutorial)](https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks): `append` and `pop` on a list.
- [Array.prototype.at() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at): `at(-1)` to read the last item, the top of a stack.
- [MIT 6.006 Introduction to Algorithms, Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/): the lectures on data structures and amortised analysis.
