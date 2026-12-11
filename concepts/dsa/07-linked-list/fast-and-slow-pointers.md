---
title: Fast and slow pointers
track: dsa
section: 07-linked-list
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Fast and slow pointers

> **TL;DR:** Two pointers walk the same list at different speeds, or at the same speed with a gap between them. With slow moving one node per step and fast moving two, slow is at the middle when fast reaches the end; and if the list loops, fast catches slow inside the loop. That is Floyd's cycle detection, with O(1) extra space, and a second phase finds the node where the loop starts. A gap of n nodes finds the n-th node from the end in one pass. Any "next" rule works, including an array whose values are read as indexes.

## Why it matters

A linked list has no length field and no indexes, so "go to the middle" or "go to the 3rd node from the end" can't jump there. Counting the nodes first and then walking again works, in two passes. Fast and slow pointers do it in one. For cycles the gain is bigger: the obvious method keeps a set of every node visited, which is O(n) memory; two pointers need O(1).

## How it works

### Finding the middle

```python
slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
# slow is the middle node
```

When fast has moved 2k nodes, slow has moved k, so slow is halfway. Which "middle" you get depends on the loop condition:

| Loop condition | 5 nodes | 6 nodes | Use it to… |
|---|---|---|---|
| `while fast and fast.next` | 3rd node | 4th node (second middle) | return the middle |
| `while fast.next and fast.next.next` | 3rd node | 3rd node (first middle) | split a list in two: the first half ends at `slow` |

To split, cut after `slow` (`second = slow.next`, then `slow.next = None`). The first half is then as long as the second, or one node longer.

### Detecting a cycle

![A list of 9 nodes whose last node links back to node 4: slow and fast meet at node 7, then a pointer from the head and one from node 7 meet at node 4, where the cycle starts](diagrams/floyd-cycle-detection.drawio.svg)

Fast enters the loop first; slow and fast meet inside it, and a second phase finds the loop's entrance.

Move slow one node and fast two nodes per step:

- If fast reaches the end (`None`), there's no cycle.
- If there's a cycle, both pointers end up going round it. From then on, each step moves fast one node closer to slow, around the loop. The gap shrinks 3, 2, 1, 0, so fast can't jump over slow: they land on the same node.

They meet within one lap of slow entering the loop, so the time is O(n) and the extra space is O(1). This is **Floyd's cycle-finding algorithm**, often called the tortoise and the hare.

Compare **nodes**, not values: `slow is fast` in Python, `slow === fast` in TypeScript. Two different nodes can hold the same value.

### Finding where the cycle starts

Name three distances:

- `a`: the number of steps from the head to the cycle's first node.
- `b`: the steps from the cycle's first node to the meeting point, going round the loop.
- `c`: the length of the loop.

When they meet, slow has taken `a + b` steps and fast twice as many. Fast's extra `a + b` steps were whole laps of the loop, so `a + b = k · c` for some whole number k ≥ 1. That gives `a = k · c − b`: from the meeting point, `a` more steps go round to the start of the cycle (finish the lap, plus whole laps).

So: after the meeting, put one pointer back at the head and move **both** one step at a time. After `a` steps, the one from the head reaches the cycle's start, and so does the one from the meeting point. They meet exactly there. In the diagram, `a = 3`, `c = 6` and `b = 3`: 3 + 3 = 6 = 1 · 6.

### Values as pointers

The idea works on anything with a "next" rule, not only on nodes. Take an array of `n + 1` numbers, each between 1 and `n`, and read each position `i` as a node whose next is position `nums[i]`:

- Every value is between 1 and `n`, so the walk from position 0 never leaves the array and never ends. It must loop.
- No value is 0, so nothing points back to position 0: it sits on the tail before the loop.
- The loop's first node is entered from two places: from the node before it on the tail, and from the last node of the loop. Both of those positions hold the same value. So the loop's entrance is a value that appears twice.

Floyd's two phases, started at position 0 with `slow = nums[slow]` and `fast = nums[nums[fast]]`, find that value in O(n) time and O(1) extra space without changing the array. This is Find the Duplicate Number. The same reading applies to "repeatedly apply a function" problems, such as checking whether repeatedly summing the squares of a number's digits reaches 1 or loops.

### A gap of n nodes

To find the n-th node from the end in one pass:

1. Start two pointers, `lead` and `trail`, at the same place.
2. Move `lead` n nodes forward.
3. Move both, one node at a time, until `lead` is on the last node.
4. `trail` is now n + 1 nodes from the end, which is the node **before** the n-th from the end: exactly what you need to remove it (`trail.next = trail.next.next`).

Start both at a dummy node in front of the head (see [Linked lists](linked-lists.md#a-dummy-head)). Then removing the head itself needs no special case, and `dummy.next` is the answer.

### Which problems use it

| Problem | What the pointers do |
|---|---|
| Linked List Cycle | Slow and fast: meet if and only if there's a loop |
| Reorder List | Slow and fast find the middle to split the list, then reverse the second half and merge |
| Remove Nth Node From End of List | Two pointers with a gap of n, starting at a dummy |
| Find the Duplicate Number | Floyd's two phases on the array read as next pointers |

## In practice

These examples use the `ListNode` class and the `build` helper from [Linked lists](linked-lists.md#in-practice).

**The middle node.** For an even length, return the second of the two middle nodes:

```python
def middle(head: ListNode | None) -> ListNode | None:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow

print(middle(build([1, 2, 3, 4, 5, 6])).val)  # 4
```

```typescript
function middle(head: ListNode | null): ListNode | null {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
  }
  return slow;
}
console.log(middle(build([1, 2, 3, 4, 5, 6]))!.val); // 4
```

**Where does the cycle start?** Phase 1 finds a meeting point or proves there's no cycle; phase 2 walks from the head and from the meeting point together:

```python
def cycle_start(head: ListNode | None) -> ListNode | None:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:                 # phase 1: they met inside the loop
            finder = head
            while finder is not slow:    # phase 2: both move one step
                finder = finder.next
                slow = slow.next
            return finder
    return None                          # fast reached the end: no cycle

head = build([1, 2, 3, 4, 5, 6, 7, 8, 9])
node, nine = head, None
while node:
    nine, node = node, node.next
nine.next = head.next.next.next          # 9 links back to 4
print(cycle_start(head).val)             # 4
```

```typescript
function cycleStart(head: ListNode | null): ListNode | null {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow!.next;
    fast = fast.next.next;
    if (slow === fast) {                    // phase 1: they met inside the loop
      let finder = head;
      while (finder !== slow) {             // phase 2: both move one step
        finder = finder!.next;
        slow = slow!.next;
      }
      return finder;
    }
  }
  return null;                              // fast reached the end: no cycle
}

const head = build([1, 2, 3, 4, 5, 6, 7, 8, 9])!;
let nine = head;
while (nine.next) nine = nine.next;
nine.next = head.next!.next!.next;          // 9 links back to 4
console.log(cycleStart(head)!.val);         // 4
```

**Is the list a palindrome?** Find the end of the first half, reverse the second half in place, and compare the two halves node by node. O(n) time, O(1) extra space:

```python
def is_palindrome(head: ListNode | None) -> bool:
    if head is None:
        return True
    slow = fast = head
    while fast.next and fast.next.next:  # slow stops at the end of the first half
        slow = slow.next
        fast = fast.next.next
    prev, curr = None, slow.next         # reverse the second half
    while curr:
        nxt = curr.next
        curr.next = prev
        prev, curr = curr, nxt
    left, right = head, prev
    while right:                         # the second half is never the longer one
        if left.val != right.val:
            return False
        left, right = left.next, right.next
    return True

print(is_palindrome(build([1, 2, 3, 2, 1])), is_palindrome(build([1, 2, 2, 3])))  # True False
```

```typescript
function isPalindrome(head: ListNode | null): boolean {
  if (!head) return true;
  let slow = head, fast = head;
  while (fast.next && fast.next.next) {   // slow stops at the end of the first half
    slow = slow.next!;
    fast = fast.next.next;
  }
  let prev: ListNode | null = null, curr = slow.next;
  while (curr) {                          // reverse the second half
    const nxt: ListNode | null = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nxt;
  }
  for (let left: ListNode | null = head, right = prev; right; left = left!.next, right = right.next) {
    if (left!.val !== right.val) return false;
  }
  return true;
}
console.log(isPalindrome(build([1, 2, 3, 2, 1])), isPalindrome(build([1, 2, 2, 3]))); // true false
```

This version leaves the list changed. If the caller still needs it, reverse the second half again before returning.

## Pitfalls

- **The wrong loop condition.** `while fast.next and fast.next.next` crashes on an empty list, and `while fast.next.next` crashes when `fast.next` is `None`. Check the nearer node first, and pick the condition by which middle you need.
- **Comparing values instead of nodes.** `slow.val == fast.val` can be true for two different nodes. Use `is` / `===`.
- **Starting the pointers at different nodes.** Some code starts `fast = head.next` so the loop can test `slow != fast`. That shifts the meeting point, and phase 2 from the head no longer lands on the cycle's start. Start both at the head and test after moving.
- **Moving fast two steps in phase 2.** In phase 2 both pointers move one step at a time.
- **Stopping one node too late for a removal.** To remove the n-th node from the end, `trail` must stop on the node before it. Starting both pointers at a dummy gives that extra step.

## Self-check

1. Slow moves one node per step, fast moves two. Why can't fast jump over slow inside a cycle?
2. A list has 8 nodes. Which node does slow stop on with `while fast and fast.next`? With `while fast.next and fast.next.next`?
3. Why does restarting one pointer at the head, and moving both one step at a time, find the cycle's first node?
4. In Find the Duplicate Number, why is position 0 a safe place to start, and why is the loop's first node the duplicate value?
5. Removing the n-th node from the end: why start both pointers at a dummy node instead of at the head?

<details>
<summary>Answers</summary>

1. Once both are in the loop, the distance from fast to slow, going forward round the loop, shrinks by exactly one per step (fast gains two, slow gains one). A distance that drops by one each step reaches 0; it can't skip from 1 to −1.
2. The 5th node with the first condition (the second of the two middles), the 4th with the second (the first middle, where the first half ends).
3. At the meeting, slow has taken `a + b` steps and fast `2(a + b)`; the difference `a + b` is a whole number of laps, `k · c`. So `a = k · c − b`, and `a` steps from the meeting point end at the cycle's start, which is also where `a` steps from the head end.
4. No value is 0, so nothing points to position 0: it's on the tail, outside the loop, and the walk from there always reaches the loop. The loop's first node is reached from two different positions (one on the tail, one in the loop), so two positions hold that same value: it's the duplicate.
5. `trail` must stop on the node before the one to remove. Starting at a dummy adds that one extra step, and when the node to remove is the head, the dummy is its predecessor, so no special case is needed.

</details>

## Related

- [Linked lists](linked-lists.md): nodes, the dummy head, and the reversal used after finding the middle.
- [Two pointers](../03-two-pointers/two-pointers.md): two indexes into an array; the same-direction form is the array version of this idea.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): a set of visited nodes, the O(n)-space way to detect a cycle.
- [Binary search on the answer](../06-binary-search/binary-search-on-the-answer.md): another way to find the duplicate, by counting the values at most `mid`, in O(n log n).
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why both phases together are still O(n).
- [Topological sort](../12-graphs/topological-sort.md): cycle detection in directed graphs, where a node can point to many others.
- [Math for coding interviews](../18-math-and-geometry/math-for-coding-interviews.md): Floyd's algorithm on a number sequence, finding the tail and loop length.

## References

- [An improved Monte Carlo factorization algorithm (Brent, 1980)](https://doi.org/10.1007/BF01933190): uses cycle finding on a sequence of numbers; the abstract credits Floyd's algorithm and describes a faster variant.
- [MIT 6.006 Introduction to Algorithms, Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/): the linked list and pointer data structure lectures.
