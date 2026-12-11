---
title: Linked lists
track: dsa
section: 07-linked-list
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Linked lists

> **TL;DR:** A linked list keeps each item in its own node, and each node points to the next one (in a doubly linked list, also to the previous one). Adding or removing a node next to one you already hold is O(1), but reaching the k-th item means walking k nodes. Most interview problems are about changing pointers without losing the rest of the list, and three tools handle most of them: a dummy head, the three-pointer reversal, and the merge loop.

## Why it matters

An array keeps its items side by side, so inserting or removing in the middle shifts everything after it: O(n). A linked list only changes a pointer or two. In everyday code arrays still usually win, because the CPU reads memory that sits together much faster than memory scattered across the heap. But linked lists are inside many structures you use: Python's `deque` is a doubly linked list of blocks, `OrderedDict` and LRU caches keep their order in one, and the Linux kernel links most of its objects this way.

Interviewers like linked lists because the code is short and the bugs are easy to make: an empty list, a single node, a head that changes, or a pointer overwritten before it was saved.

## How it works

### Nodes and pointers

A node holds a value and a reference to the next node. The list is just a reference to its first node, the **head**; the last node, the **tail**, points to nothing (`None` in Python, `null` in TypeScript).

```python
class ListNode:
    def __init__(self, val: int = 0, next: "ListNode | None" = None):
        self.val = val
        self.next = next
```

```typescript
class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val = 0, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}
```

Keep two kinds of assignment apart. `node = node.next` moves **your variable** one step; the list doesn't change. `node.next = other` changes **the list**: whatever `node.next` pointed to before is now unreachable from `node`, and if nothing else points to it, it's lost.

### Singly and doubly linked

A **singly** linked list has only `next`. A **doubly** linked list also has `prev`, so you can walk backwards, and a node can unlink itself because it knows both neighbours.

| Operation | Dynamic array | Singly linked list | Doubly linked list |
|---|---|---|---|
| Read the k-th item | O(1) | O(k) | O(k) |
| Insert or remove at the front | O(n) | O(1) | O(1) |
| Append at the back | O(1) amortised | O(1) if you keep a tail pointer | O(1) |
| Remove the last item | O(1) | O(n): you must find the node before it | O(1) |
| Insert after a node you hold | O(n) | O(1) | O(1) |
| Remove a node you hold | O(n) | O(n): you must find the node before it | O(1) |
| Find a value | O(n) | O(n) | O(n) |
| Extra memory | spare capacity | one pointer per item | two pointers per item |

Removing a node always means changing the `next` of the node **before** it. A singly linked list doesn't know that node, so many algorithms keep a `prev` pointer as they walk, or stop one node early.

### A dummy head

Code that removes or inserts nodes usually needs a special case for the head, because the head has no node before it. A **dummy head** (also called a sentinel) is a throwaway node placed in front of the real head: `dummy = ListNode(0, head)`. Now every real node has a node before it, one code path handles them all, and the answer is `dummy.next`, whatever happened to the old head.

Use one whenever the head might change or you're building a new list: removing nodes, merging, partitioning, adding numbers digit by digit. Doubly linked lists often use two sentinels, one at each end, so that inserting and removing never meet a `None` neighbour.

### In-place reversal

![Reversing 1 → 2 → 3 → 4: at each step the current node's next pointer is turned to point back at the previous node, until prev is the old tail](diagrams/reverse-linked-list.drawio.svg)

Each step turns one arrow around, so the reversed part (green) grows from the left while `curr` walks right.

Three pointers walk the list together: `prev` (the reversed part so far, starting at `None`), `curr` (the node being turned) and `nxt` (the rest of the list, saved before it's cut off):

```python
def reverse(head: ListNode | None) -> ListNode | None:
    prev, curr = None, head
    while curr:
        nxt = curr.next      # 1. save the rest of the list
        curr.next = prev     # 2. turn this node's pointer around
        prev = curr          # 3. the reversed part now starts here
        curr = nxt           # 4. move on
    return prev              # the old tail is the new head
```

```typescript
function reverse(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  let curr = head;
  while (curr) {
    const nxt = curr.next;   // 1. save the rest of the list
    curr.next = prev;        // 2. turn this node's pointer around
    prev = curr;             // 3. the reversed part now starts here
    curr = nxt;              // 4. move on
  }
  return prev;               // the old tail is the new head
}
```

O(n) time, O(1) extra space. A recursive version also works (reverse the rest, then make the next node point back to this one), but it uses one stack frame per node, so it's O(n) space and can hit Python's recursion limit of about 1000 frames (see [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md)).

Many harder problems reverse only **part** of a list: a range of positions, each group of k nodes, or the second half. The loop is the same; the extra work is remembering the node just before the part and the node just after it, then reconnecting both ends.

### Merging two sorted lists

To merge two sorted lists, keep a dummy head and a `tail` pointer to the last node of the result:

1. Compare the first nodes of the two lists.
2. Attach the smaller one to `tail.next`, move that list forward one node, and move `tail` to the node just attached.
3. When one list runs out, attach the whole rest of the other with one assignment: it's already sorted.
4. Return `dummy.next`.

This is O(n + m) time and O(1) extra space, because it reuses the existing nodes instead of copying them. The same merge is the combine step of merge sort, which sorts a linked list in O(n log n) without needing access by index ([Sorting algorithms](../01-foundations/sorting-algorithms.md)).

With **k** sorted lists, merging them one by one into a growing result costs O(k · N) for N nodes in total. Two faster ways, both O(N log k):

- **A min-heap** of the k current first nodes: pop the smallest, attach it, push its successor.
- **Merging in pairs:** merge lists 1 and 2, 3 and 4, and so on, then merge the results in pairs again. There are log k rounds, and each round touches every node once.

### Which tool for which question

| The problem asks you to… | Tool | Problems in this section |
|---|---|---|
| Turn the list around, fully or in pieces | In-place reversal | Reverse Linked List, Reorder List, Reverse Nodes in K Group |
| Build a new list, or the head may change | Dummy head | Merge Two Sorted Lists, Remove Nth Node From End of List, Add Two Numbers |
| Combine sorted lists | The merge loop, a heap for k lists | Merge Two Sorted Lists, Merge K Sorted Lists |
| Find the middle, a cycle, or the n-th node from the end | [Fast and slow pointers](fast-and-slow-pointers.md) | Reorder List, Linked List Cycle, Find the Duplicate Number |
| Find a node by key in O(1) | [A hash map plus a linked list](combining-a-hash-map-and-a-linked-list.md) | Copy List With Random Pointer, LRU Cache |

## In practice

The examples below use two small helpers, to build a list from values and to read it back:

```python
def build(values: list[int]) -> ListNode | None:
    dummy = tail = ListNode()
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next

def to_list(head: ListNode | None) -> list[int]:
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out
```

```typescript
function build(values: number[]): ListNode | null {
  const dummy = new ListNode();
  let tail = dummy;
  for (const v of values) { tail.next = new ListNode(v); tail = tail.next; }
  return dummy.next;
}

function toList(head: ListNode | null): number[] {
  const out: number[] = [];
  for (let node = head; node; node = node.next) out.push(node.val);
  return out;
}
```

**A dummy head: remove every node with a given value.** The head itself may go, so the loop starts at the dummy and always looks one node ahead:

```python
def remove_value(head: ListNode | None, target: int) -> ListNode | None:
    dummy = ListNode(0, head)
    node = dummy
    while node.next:
        if node.next.val == target:
            node.next = node.next.next   # skip it; don't move, the new next may match too
        else:
            node = node.next
    return dummy.next

print(to_list(remove_value(build([7, 7, 3, 7, 5]), 7)))  # [3, 5]
```

```typescript
function removeValue(head: ListNode | null, target: number): ListNode | null {
  const dummy = new ListNode(0, head);
  let node = dummy;
  while (node.next) {
    if (node.next.val === target) node.next = node.next.next;  // skip it; don't move
    else node = node.next;
  }
  return dummy.next;
}
console.log(toList(removeValue(build([7, 7, 3, 7, 5]), 7)).join(", ")); // 3, 5
```

**Two dummy heads: partition around a value.** Put nodes below `x` in one list and the rest in another, keeping their order, then join the two. Cutting the end of the second list matters: its last node may still point into the first list.

```python
def partition(head: ListNode | None, x: int) -> ListNode | None:
    small = small_tail = ListNode()
    big = big_tail = ListNode()
    while head:
        if head.val < x:
            small_tail.next = small_tail = head
        else:
            big_tail.next = big_tail = head
        head = head.next
    big_tail.next = None              # cut the old link, or the list may loop
    small_tail.next = big.next
    return small.next

print(to_list(partition(build([4, 1, 5, 2, 3]), 3)))  # [1, 2, 4, 5, 3]
```

```typescript
function partition(head: ListNode | null, x: number): ListNode | null {
  const small = new ListNode(), big = new ListNode();
  let smallTail = small, bigTail = big;
  for (let node = head; node; node = node.next) {
    if (node.val < x) { smallTail.next = node; smallTail = node; }
    else { bigTail.next = node; bigTail = node; }
  }
  bigTail.next = null;               // cut the old link, or the list may loop
  smallTail.next = big.next;
  return small.next;
}
console.log(toList(partition(build([4, 1, 5, 2, 3]), 3)).join(", ")); // 1, 2, 4, 5, 3
```

In Python, `small_tail.next = small_tail = head` assigns from left to right: first `small_tail.next = head`, then `small_tail = head`. That's the order you want here, but chained and tuple assignments with pointers are easy to get wrong; when in doubt, write two lines.

**Reversal inside a list: reverse positions `left` to `right` (counting from 1).** Walk to the node before the range, reverse `right − left + 1` nodes with the usual loop, then reconnect both ends:

```python
def reverse_between(head: ListNode | None, left: int, right: int) -> ListNode | None:
    dummy = ListNode(0, head)
    before = dummy
    for _ in range(left - 1):
        before = before.next          # the node just before the range
    first = before.next               # will become the last node of the range
    prev, curr = None, first
    for _ in range(right - left + 1):
        nxt = curr.next
        curr.next = prev
        prev, curr = curr, nxt
    before.next = prev                # the range's new first node
    first.next = curr                 # the node just after the range
    return dummy.next

print(to_list(reverse_between(build([1, 2, 3, 4, 5, 6]), 2, 5)))  # [1, 5, 4, 3, 2, 6]
```

```typescript
function reverseBetween(head: ListNode | null, left: number, right: number): ListNode | null {
  const dummy = new ListNode(0, head);
  let before = dummy;
  for (let i = 1; i < left; i++) before = before.next!;  // the node just before the range
  const first = before.next!;                            // will become the range's last node
  let prev: ListNode | null = null, curr: ListNode | null = first;
  for (let i = left; i <= right; i++) {
    const nxt: ListNode | null = curr!.next;
    curr!.next = prev;
    prev = curr;
    curr = nxt;
  }
  before.next = prev;   // the range's new first node
  first.next = curr;    // the node just after the range
  return dummy.next;
}
console.log(toList(reverseBetween(build([1, 2, 3, 4, 5, 6]), 2, 5)).join(", ")); // 1, 5, 4, 3, 2, 6
```

The dummy matters when `left` is 1: then `before` is the dummy, and the new head is read from `dummy.next`.

## Pitfalls

- **Cutting a link before saving it.** Write `curr.next = prev` before `nxt = curr.next`, and the rest of the list is gone. Save first, then rewire.
- **Python tuple assignment in the wrong order.** `prev, curr.next, curr = curr, prev, curr.next` works, but `curr, curr.next, prev = curr.next, prev, curr` doesn't: the targets are assigned left to right, so `curr` already points to the next node when `curr.next` is set. If you use one line, check it on two nodes, or write separate lines.
- **Forgetting to cut the end.** After moving nodes around (partitioning, reordering, splitting into halves), the new last node may still point to an old neighbour, which can make a cycle. Set its `next` to `None` / `null`.
- **Returning the old head.** After removals or a reversal, the old head may no longer be first. Return `dummy.next`, or the pointer your loop ended with.
- **Reading `.next` of nothing.** `fast.next.next` fails when `fast.next` is `None`. Test the nearer node first: `while fast and fast.next`.

## Self-check

1. Why is removing a node you hold O(1) in a doubly linked list but O(n) in a singly linked one?
2. In the reversal loop, what happens if you set `curr.next = prev` before saving `curr.next`?
3. When do you need a dummy head? What does the function return when it uses one?
4. Merging two sorted lists of lengths n and m: what are the time and the extra space, and why is attaching the leftover O(1)?
5. Reading every item is O(n) for both an array and a linked list. Why is the array usually much faster in practice?

<details>
<summary>Answers</summary>

1. Removing a node means pointing its predecessor past it. A doubly linked node knows its predecessor through `prev`, so the change is immediate. A singly linked node doesn't, so you must walk from the head to find it.
2. `curr.next` is overwritten, and the only reference to the rest of the list is gone. The loop can't move forward, and the nodes after `curr` are lost.
3. When the head may change (removing it, merging, building a new list), or simply to avoid a special case for the first node. It returns `dummy.next`, which is the real head after all changes.
4. O(n + m) time, since each step attaches one node, and O(1) extra space, since the existing nodes are relinked rather than copied. The leftover list is already sorted and already linked, so one pointer assignment attaches all of it.
5. Array items sit next to each other in memory, so the CPU loads many of them with one memory read and can predict the next read. Linked list nodes are scattered, so each step may wait for a separate, slower memory read.

</details>

## Related

- [Fast and slow pointers](fast-and-slow-pointers.md): finding the middle, a cycle, or the n-th node from the end in one pass.
- [Combining a hash map and a linked list](combining-a-hash-map-and-a-linked-list.md): O(1) lookup plus O(1) reordering, as in an LRU cache.
- [Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md): contiguous memory and O(1) indexing, the trade a linked list gives up.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): why recursive reversal uses O(n) stack space.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): merge sort, whose merge step is the merge loop above.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why reaching the k-th node is O(k).
- [Top k and two heaps](../10-heap-priority-queue/top-k-and-two-heaps.md): k-way merge with a heap, the way to merge k sorted lists in O(N log k).
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): a linked list is a graph where each node has at most one outgoing edge.
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): the carry loop for adding numbers stored as digits.

## References

- [MIT 6.006 Introduction to Algorithms, Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/): the Lecture 2 notes (Data Structures) compare the cost of each operation on a linked list, a static array and a dynamic array.
- [collections.deque (Python docs)](https://docs.python.org/3/library/collections.html#collections.deque): O(1) appends and pops at both ends, but O(n) indexed access in the middle.
- [_collectionsmodule.c (CPython)](https://github.com/python/cpython/blob/main/Modules/_collectionsmodule.c): the comments explain that a deque is a doubly linked list of fixed-size blocks.
- [include/linux/list.h (Linux kernel)](https://github.com/torvalds/linux/blob/master/include/linux/list.h): the kernel's circular doubly linked list, built around a sentinel head node.
