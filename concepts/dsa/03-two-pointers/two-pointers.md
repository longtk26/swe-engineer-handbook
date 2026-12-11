---
title: Two pointers
track: dsa
section: 03-two-pointers
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Two pointers

> **TL;DR:** Keep two indexes into the same array and move them by a rule, so each step rules out at least one item for good. When the array is sorted, pointers at the two ends can find a pair with a given sum in O(n) instead of checking all O(n²) pairs. A second form moves both pointers in the same direction, a fast one reading and a slow one writing, to change an array in place with O(1) extra space. Sorting first (O(n log n)) makes the pattern work on unsorted input, at the cost of the original indexes.

## Why it matters

The brute force for "find two items that…" is a nested loop over every pair: O(n²). Two pointers is the most common way to get that down to O(n) when the data is sorted, or can be sorted, without the extra memory a hash map needs. Interviewers also like it because the code is short but the reasoning isn't: you have to say **why** moving a pointer never skips the answer, and that argument is what they're listening for.

## How it works

### Opposite ends

Put `i` at the start and `j` at the end of a sorted array and look at `nums[i] + nums[j]`:

- **Too small:** move `i` right. `nums[i]` plus anything still in range is at most `nums[i] + nums[j]`, because `nums[j]` is the biggest value left. So `nums[i]` can't be part of any pair that reaches the target, and dropping it loses nothing.
- **Too big:** move `j` left. By the same argument the other way round, `nums[j]` is too big even with the smallest value left.
- **Equal:** found.

![Pointers at both ends of 1, 3, 4, 6, 9, 11 looking for the sum 13: the sum 12 moves the left pointer right, 14 moves the right pointer left, 12 moves the left pointer right again, and 4 + 9 = 13 is found](diagrams/two-pointer-pair-sum.drawio.svg)

Each step removes one item from the range, so the loop runs at most n − 1 times: O(n) time, O(1) space. The same shape works for any rule that says which end can be thrown away. "Is this string a palindrome?" compares the two ends and moves both inward. "Which pair of lines holds the most water?" moves the shorter line, because the shorter one limits the height.

### Same direction

Both pointers start at the left. A **read** pointer visits every item; a **write** pointer marks where the next kept item goes. Everything before `write` is the finished part of the answer. Removing duplicates from a sorted array, moving zeros to the end, or filtering in place all use this form. It's still O(n), and the extra space is O(1) because the array is reused.

### Sort, then two pointers

Unsorted input can often be sorted first. That costs O(n log n), which is still better than O(n²). For a problem with three items, such as "find all triples that sum to 0", fix the first item with an outer loop and run the opposite-ends search on the rest: O(n²) instead of O(n³).

Sorting also puts equal values next to each other, which makes duplicates easy to skip: after using a value, move past every copy of it. The price is that the original positions are lost. If the answer must be the original indexes and the input isn't sorted, a hash map is usually the better tool (see [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md)).

## In practice

**Opposite ends: squares of a sorted array.** The input `[-4, -1, 0, 3, 10]` is sorted, but its squares aren't, because big negative numbers have big squares. The biggest square is always at one of the two ends, so fill the output from the back:

```python
def sorted_squares(nums: list[int]) -> list[int]:
    out = [0] * len(nums)
    i, j = 0, len(nums) - 1
    for k in range(len(nums) - 1, -1, -1):   # fill from the biggest square down
        if abs(nums[i]) > abs(nums[j]):
            out[k] = nums[i] ** 2
            i += 1
        else:
            out[k] = nums[j] ** 2
            j -= 1
    return out

print(sorted_squares([-4, -1, 0, 3, 10]))  # [0, 1, 9, 16, 100]
```

```typescript
function sortedSquares(nums: number[]): number[] {
  const out = new Array<number>(nums.length);
  let i = 0, j = nums.length - 1;
  for (let k = nums.length - 1; k >= 0; k--) {   // fill from the biggest square down
    if (Math.abs(nums[i]) > Math.abs(nums[j])) { out[k] = nums[i] ** 2; i++; }
    else { out[k] = nums[j] ** 2; j--; }
  }
  return out;
}
console.log(sortedSquares([-4, -1, 0, 3, 10]).join(", ")); // 0, 1, 9, 16, 100
```

**Same direction: remove duplicates from a sorted array in place.** Return how many unique values there are; they fill the front of the array:

```python
def remove_duplicates(nums: list[int]) -> int:
    if not nums:
        return 0
    write = 1                        # nums[:write] holds the unique values so far
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return write

nums = [1, 1, 2, 3, 3, 3, 4]
k = remove_duplicates(nums)
print(k, nums[:k])  # 4 [1, 2, 3, 4]
```

```typescript
function removeDuplicates(nums: number[]): number {
  if (nums.length === 0) return 0;
  let write = 1;                       // nums[0..write) holds the unique values so far
  for (let read = 1; read < nums.length; read++) {
    if (nums[read] !== nums[write - 1]) nums[write++] = nums[read];
  }
  return write;
}
const nums = [1, 1, 2, 3, 3, 3, 4];
const k = removeDuplicates(nums);
console.log(k, nums.slice(0, k).join(", ")); // 4 1, 2, 3, 4
```

**Sort, then two pointers: count pairs with a sum below a target.** Once `nums[i] + nums[j]` is small enough, every index between `i` and `j` also works with `nums[i]`, so all of them are counted in one step:

```python
def count_pairs_below(nums: list[int], target: int) -> int:
    nums = sorted(nums)
    i, j, count = 0, len(nums) - 1, 0
    while i < j:
        if nums[i] + nums[j] < target:
            count += j - i   # nums[i] pairs with every index from i + 1 to j
            i += 1
        else:
            j -= 1
    return count

print(count_pairs_below([-1, 1, 2, 3, 1], 2))  # 3
```

```typescript
function countPairsBelow(input: number[], target: number): number {
  const nums = input.toSorted((a, b) => a - b);   // numeric sort, input unchanged
  let i = 0, j = nums.length - 1, count = 0;
  while (i < j) {
    if (nums[i] + nums[j] < target) { count += j - i; i++; }
    else j--;
  }
  return count;
}
console.log(countPairsBelow([-1, 1, 2, 3, 1], 2)); // 3
```

The three pairs are −1 with each of 1, 1 and 2. In TypeScript, `sort()` and `toSorted()` without a compare function sort numbers as strings (`[10, 9]` stays as it is), so always pass `(a, b) => a - b`.

## Pitfalls

- **Using opposite ends on unsorted data.** The "too small, so drop the left one" argument only holds when the array is sorted.
- **`i <= j` instead of `i < j`.** With `<=`, an item can be paired with itself.
- **Not skipping duplicates after sorting.** The same triple is reported several times. Skip repeats of the fixed value and of the inner values after a match.
- **Sorting when the answer needs original indexes.** Sorting moves the items; keep `(value, index)` pairs, or use a hash map instead.
- **Moving the wrong pointer.** If you can't say why the item you drop can't be in the answer, the rule is probably wrong. Check it on a small example before you code.

## Self-check

1. In a sorted array, `nums[i] + nums[j]` is less than the target. Why is it safe to move `i` and not `j`?
2. What are the time and space costs of finding a pair with a given sum by sorting, then using two pointers? Of using a hash map?
3. In the same-direction form, what is true of everything before the write pointer?
4. Why does the pair count add `j − i` at once instead of 1?

<details>
<summary>Answers</summary>

1. `nums[j]` is the biggest value left, so `nums[i]` plus any remaining value is at most `nums[i] + nums[j]`, which is already too small. `nums[i]` can't be in any pair that reaches the target. Moving `j` would make the sum smaller still.
2. Sorting costs O(n log n) time, and the scan adds O(n); the extra space is O(1) if you can sort in place (Python's sort uses up to O(n) itself). A hash map costs O(n) time and O(n) space, and it keeps the original indexes.
3. It is the finished part of the answer: the items kept so far, in their final order.
4. Because the array is sorted, if `nums[i] + nums[j]` is below the target, so is `nums[i] + nums[m]` for every `m` between `i + 1` and `j`. That is `j − i` pairs, and `nums[i]` takes part in no other pair, so it can be dropped.

</details>

## Related

- [Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md): the arrays the pointers index into.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the alternative when the input isn't sorted and the original indexes matter.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): the O(n log n) step in "sort, then two pointers".
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why an O(n) scan after an O(n log n) sort is O(n log n) in total.
- [Sliding window](../04-sliding-window/sliding-window.md): two same-direction pointers that bound a range, grown on the right and shrunk on the left.
- [Monotonic stack](../05-stack/monotonic-stack.md): another way to solve Trapping Rain Water, filling water layer by layer.
- [Binary search](../06-binary-search/binary-search.md): the other main way to use sorted order, finding one value in O(log n).
- [Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md): two pointers on a linked list, at different speeds or with a gap.
- [Subsets, combinations and permutations](../11-backtracking/subsets-combinations-and-permutations.md): the same sort-then-skip-equal-neighbours trick to avoid repeated combinations.
- [1-D dynamic programming patterns](../14-1d-dynamic-programming/1-d-dynamic-programming-patterns.md): two pointers moving outwards from each centre to find palindromes.
- [Interval problems](../17-intervals/interval-problems.md): walking sorted start times and end times together to count overlaps.
- [Matrix techniques](../18-math-and-geometry/matrix-techniques.md): reversing each row in place as one step of rotating a matrix.

## References

- [Sorting techniques (Python docs)](https://docs.python.org/3/howto/sorting.html): `sorted()`, `list.sort()` and key functions; Python's sorts are stable.
- [Array.prototype.toSorted() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted): returns a sorted copy; without a compare function it sorts by string order.
