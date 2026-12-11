---
title: Arrays and strings
track: dsa
section: 02-arrays-and-hashing
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Arrays and strings

> **TL;DR:** An array keeps its items side by side in memory, so reading or writing index `i` is O(1), but inserting or deleting in the middle shifts everything after it, O(n). A dynamic array (Python `list`, JavaScript array) grows by copying into a bigger block, which keeps appending O(1) amortised. Strings are arrays of characters that can't be changed in place, in both Python and JavaScript: build them in a list and join once.

## Why it matters

Most interview inputs are arrays or strings, and many "simple" solutions are slow only because of an array operation that looks cheap: inserting at the front, slicing in a loop, or adding to a string one character at a time. Knowing what each operation costs is what lets you say "this is O(n)" with confidence.

## How it works

### Side by side in memory

The items sit in one block. To find item `i`, the computer computes `start + i × item size` and reads that address: one step, whatever the size of the array. (A Python list stores references to objects rather than the objects themselves, but the references sit side by side, so indexing is still O(1).)

| Operation | Cost | Why |
|---|---|---|
| Read or write `a[i]` | O(1) | Address arithmetic |
| Append or pop at the end | O(1) amortised | Usually a free slot is waiting |
| Insert or delete at index `i` | O(n − i) | Every later item moves one place |
| Insert or delete at the front | O(n) | Every item moves |
| Search for a value (unsorted) | O(n) | Check each item |
| Slice `a[i:j]` / `a.slice(i, j)` | O(j − i) | Copies the items |

### How a dynamic array grows

![A full array of capacity 4 copies its items into a block of capacity 8 to make room for a fifth](diagrams/array-growth.drawio.svg)

Only the append that finds the block full pays for a copy; the appends after it are free until the new block fills up.

The array keeps spare capacity. When it runs out, it allocates a bigger block and copies everything over. Because each new block is larger by a fixed proportion, the total copying over n appends is O(n), so each append costs O(1) on average (*amortised*). Measured with `sys.getsizeof` on CPython, a list's capacity steps through 0, 4, 8, 16, 24, 32, 40, 52, 64, 76, 92… as items are appended: it grows by about one-eighth plus a little each time.

### Strings

- **Immutable.** In Python and JavaScript, `s[0] = "x"` is not allowed. Every change makes a new string, so adding one character at a time in a loop can copy the whole string at each step: O(n²) in the worst case. Collect pieces in a list and call `"".join(parts)` (Python) or `parts.join("")` (JavaScript) once.
- **Length counts different things.** Python's `len("😀")` is 1 (code points). JavaScript's `"😀".length` is 2, because JavaScript strings are sequences of UTF-16 code units; `[..."😀"].length` is 1. Interview problems usually restrict input to ASCII, but ask.
- **Letters as indexes.** For lowercase English letters, `ord(c) - ord("a")` (Python) or `c.charCodeAt(0) - 97` (TypeScript) turns a letter into 0–25, so a 26-slot array can replace a hash map.

### Packing a list of strings into one string

Joining with a separator such as `","` breaks as soon as a string contains a comma. A **length prefix** never breaks: write each string's length, a marker, then the string itself, as in `5#hello5#world`. The reader reads digits up to the marker, then takes exactly that many characters, whatever they are. Network protocols frame messages the same way.

## In practice

Two in-place moves come back in many problems. Both use O(1) extra space.

**Reverse with two indexes:**

```python
def reverse_in_place(a: list) -> None:
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]
        i, j = i + 1, j - 1

nums = [1, 2, 3, 4]
reverse_in_place(nums)
print(nums)  # [4, 3, 2, 1]
```

**Remove items without shifting each time:** keep a "write" index and copy forward only the items you keep. One pass, O(n), instead of O(n) per deletion.

```typescript
function removeValue(a: number[], val: number): number {
  let write = 0;
  for (const x of a) if (x !== val) a[write++] = x;
  a.length = write;            // drop the tail
  return write;
}
const xs = [3, 1, 3, 2, 3];
console.log(removeValue(xs, 3), xs); // 2 [ 1, 2 ]
```

**Build strings with join:**

```python
parts = []
for word in ["array", "and", "string"]:
    parts.append(word.upper())
print("-".join(parts))  # ARRAY-AND-STRING
```

## Pitfalls

- **Inserting at the front in a loop.** `a.insert(0, x)` or `arr.unshift(x)` n times is O(n²). Append and reverse once at the end, or use a deque.
- **Adding to a string in a loop.** Build a list of pieces and join once.
- **Changing a list while looping over it.** Removing items during a `for` loop skips items. Loop over a copy, build a new list, or use the write-index technique.
- **Off-by-one with slices and ranges.** `a[i:j]`, `range(i, j)` and `slice(i, j)` all exclude `j`.
- **Assuming one character is one unit in JavaScript.** Emoji and some other characters are two UTF-16 units, so `.length` and indexing count them as two.

## Self-check

1. Why is reading `a[500000]` as fast as reading `a[0]`?
2. Appending sometimes copies the whole list. Why is appending still called O(1)?
3. Why is `result = result + c` inside a loop over a long string a problem, and what do you do instead?
4. Why does a length prefix work where a separator character fails?

<details>
<summary>Answers</summary>

1. The address of item `i` is computed directly as `start + i × item size`; no other items are read.
2. The block grows by a fixed proportion, so copies are rare and their total over n appends is O(n): O(1) per append on average (amortised).
3. Strings can't change, so each `+` may copy the whole string built so far: O(n²) overall in the worst case. Collect the pieces in a list and join once, O(n).
4. The reader knows exactly how many characters belong to each string, so it never has to look for a separator inside the content. Any character, including the marker, can appear in the strings.

</details>

## Related

- [Hash maps and sets](hash-maps-and-sets.md): fast lookup by value, which arrays can't do.
- [Frequency counting and bucket sort](frequency-counting-and-bucket-sort.md): a 26-slot array as a counter.
- [Prefix sums and products](prefix-sums-and-products.md): precomputing over an array to answer range questions in O(1).
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): amortised cost and hidden loops.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): list and array operations in both languages.
- [Two pointers](../03-two-pointers/two-pointers.md): two indexes into one array, changing it in place.
- [Stacks](../05-stack/stacks.md): a dynamic array used only at its end, with O(1) push and pop.
- [Binary search](../06-binary-search/binary-search.md): O(log n) search that relies on O(1) lookup by index in a sorted array.
- [Linked lists](../07-linked-list/linked-lists.md): nodes joined by pointers, giving up O(1) indexing for O(1) inserts and removals next to a node.

## References

- [listobject.c (CPython)](https://github.com/python/cpython/blob/main/Objects/listobject.c): the list's over-allocation and its growth pattern, in the comments of `list_resize`.
- [Time complexity of operations on built-in types (Python docs)](https://docs.python.org/3/builtins/time-complexity.html): the cost of every list operation.
- [String: length (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/length): length in UTF-16 code units.
- [Array.prototype.join() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/join): joining array items into one string.
