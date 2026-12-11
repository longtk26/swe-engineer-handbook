---
title: Combining a hash map and a linked list
track: dsa
section: 07-linked-list
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Combining a hash map and a linked list

> **TL;DR:** A hash map finds a key in O(1) but can't cheaply keep its items in an order you change. A doubly linked list can move or remove a node in O(1) but can't find one quickly. Keep the items as nodes in the list and map each key to its node, and you get both: O(1) lookup and O(1) reordering. That's how an LRU cache works, and how Python's `OrderedDict` is built. The same "key to node" map also copies a list whose nodes have extra pointers: map each old node to its new copy.

## Why it matters

Design questions often ask for a class where every operation is O(1), and no single structure gives all of them. "Keep the most recently used items, find any of them instantly, and throw out the oldest when full" is the classic case: the **LRU cache** (least recently used), one of the most common design problems in interviews. Real caches use the same eviction rule or a cheaper approximation of it, from CPU caches to Redis (see [Caching basics](../../backend/04-caching/caching-basics.md)). The skill being tested is choosing two structures that cover each other's weak spots, then keeping them in sync.

## How it works

### What each part brings

| Operation | Hash map alone | Doubly linked list alone | Both together |
|---|---|---|---|
| Find an item by key | O(1) | O(n): walk the list | O(1): the map gives the node |
| Move a given item to the end | no order to change | O(1) once you hold the node | O(1) |
| Remove a given item | O(1) | O(1) once you hold the node | O(1) |
| Find the oldest item | O(n), or not possible | O(1): the node after the head | O(1) |

The map answers "where is it?" and the list answers "what order are they in?". Every change must update both.

### The LRU cache

![An LRU cache with capacity 3: a hash map from keys 6, 7 and 5 to nodes in a doubly linked list between head and tail sentinels, least recently used next to head and most recently used next to tail](diagrams/lru-cache-structure.drawio.svg)

The list order is the usage order: the node next to `head` is the next to be evicted, and every use moves a node to just before `tail`.

The cache keeps a map `key → node` and a doubly linked list ordered by last use:

- **`get(key)`:** look the key up in the map. If it's missing, return −1. Otherwise unlink its node, insert it just before `tail` (it's now the most recent), and return its value.
- **`put(key, value)`:** if the key exists, update its node's value and move it before `tail`. If not, create a node, insert it before `tail`, and add it to the map. Then, if there are more keys than the capacity, unlink the node after `head` and delete **its key** from the map.

Three design choices make this work:

1. **Doubly linked.** Unlinking a node you hold means changing its predecessor's `next`. With `prev` pointers that's O(1); a singly linked list would have to search for the predecessor.
2. **Each node stores its key.** When you evict the node after `head`, the map entry must go too, and the node is the only place that knows which key it belongs to.
3. **Two sentinels.** `head` and `tail` are dummy nodes that never move. Every real node always has a node on both sides, so unlinking and inserting need no `None` checks.

Both operations are O(1) time, and the cache uses O(capacity) space.

### Shortcuts in the standard library

Both languages have an ordered map that does the list work for you:

- **Python:** `collections.OrderedDict` has `move_to_end(key)` and `popitem(last=False)` (remove the oldest), both O(1). Inside, CPython builds it as a dict that maps each key to a link in a circular doubly linked list with one sentinel: the same design as above. To cache function results, `functools.lru_cache` does the whole job.
- **TypeScript:** a `Map` iterates in insertion order. Deleting a key and setting it again moves it to the end, and `map.keys().next().value` is the oldest key.

In an interview, mention the shortcut, and expect to be asked to build the list yourself: that's the part being tested.

### Copying a list with extra pointers

Some lists have a second pointer per node, `random`, that can point to any node of the list or to nothing. Copying `next` is easy, but a `random` pointer may lead to a node that hasn't been copied yet. A map from each old node to its copy solves it in two passes:

1. Walk the list and create a copy of each node: `copy_of[old] = new node with old's value`.
2. Walk again and wire the copies: `copy_of[old].next = copy_of[old.next]` and `copy_of[old].random = copy_of[old.random]`, with `None` mapping to `None`.

That's O(n) time and O(n) extra space. The map lets every pointer in the copy be translated from "old node" to "matching new node". The same idea copies any structure with shared or cyclic references, such as a graph.

There's an O(1)-extra-space version that uses the list itself as the map. Insert each copy right after its original (`A → A' → B → B' → …`); then the copy of any node `X` is `X.next`, so `A'.random = A.random.next`. Finally, split the two lists apart, restoring the original's `next` pointers.

## In practice

**The first value seen exactly once, in a stream.** Values arrive one at a time, and at any moment you must report the earliest value that has appeared only once so far. Keep the values seen once in a doubly linked list, in arrival order, and map each value to its node. When a value shows up a second time, unlink its node in O(1). The answer is always the node after `head`.

```python
class Node:
    def __init__(self, val: int = 0):
        self.val = val
        self.prev: Node | None = None
        self.next: Node | None = None

class FirstUnique:
    def __init__(self):
        self.head, self.tail = Node(), Node()          # sentinels
        self.head.next, self.tail.prev = self.tail, self.head
        self.node: dict[int, Node] = {}                # values seen once, to their node
        self.repeated: set[int] = set()

    def _unlink(self, n: Node) -> None:
        n.prev.next, n.next.prev = n.next, n.prev

    def _append(self, n: Node) -> None:                # insert just before tail
        n.prev, n.next = self.tail.prev, self.tail
        self.tail.prev.next = n
        self.tail.prev = n

    def add(self, val: int) -> None:
        if val in self.repeated:
            return
        if val in self.node:                           # second time: no longer unique
            self._unlink(self.node.pop(val))
            self.repeated.add(val)
        else:
            self.node[val] = Node(val)
            self._append(self.node[val])

    def first(self) -> int:
        return self.head.next.val if self.head.next is not self.tail else -1

stream = FirstUnique()
for x in [4, 9, 4, 2, 9]:
    stream.add(x)
    print(x, "->", stream.first())   # 4 -> 4, 9 -> 4, 4 -> 9, 2 -> 9, 9 -> 2
```

```typescript
class DNode {
  val: number;
  prev: DNode | null = null;
  next: DNode | null = null;
  constructor(val = 0) { this.val = val; }
}

class FirstUnique {
  private head = new DNode();             // sentinels
  private tail = new DNode();
  private node = new Map<number, DNode>(); // values seen once, to their node
  private repeated = new Set<number>();

  constructor() {
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  private unlink(n: DNode): void {
    n.prev!.next = n.next;
    n.next!.prev = n.prev;
  }

  private append(n: DNode): void {        // insert just before tail
    n.prev = this.tail.prev;
    n.next = this.tail;
    this.tail.prev!.next = n;
    this.tail.prev = n;
  }

  add(val: number): void {
    if (this.repeated.has(val)) return;
    const n = this.node.get(val);
    if (n) {                              // second time: no longer unique
      this.unlink(n);
      this.node.delete(val);
      this.repeated.add(val);
    } else {
      const fresh = new DNode(val);
      this.node.set(val, fresh);
      this.append(fresh);
    }
  }

  first(): number {
    return this.head.next !== this.tail ? this.head.next!.val : -1;
  }
}

const stream = new FirstUnique();
for (const x of [4, 9, 4, 2, 9]) {
  stream.add(x);
  console.log(x, "->", stream.first()); // 4 -> 4, 9 -> 4, 4 -> 9, 2 -> 9, 9 -> 2
}
```

`add` and `first` are both O(1). Without the list, `first` would scan the map for the earliest unique value: O(n) per call. The `_unlink` and `_append` helpers, with their two sentinels, are the same ones an LRU cache needs; it only adds "move to the end on use" and "evict after `head` when full".

## Pitfalls

- **Updating only one of the two structures.** Evicting a node without deleting its key leaves the map pointing to a node that's no longer in the list, so `get` returns a value that should be gone. Every add, move and remove touches both.
- **Not storing the key in the node.** At eviction time you hold the node after `head`, and you need its key to delete the map entry.
- **Fixing only one neighbour when unlinking.** Removing a node from a doubly linked list changes two pointers: `prev.next` and `next.prev`. Inserting changes four.
- **Treating `put` on an existing key as a new key.** It must update the value and move the node, without adding a second node or evicting anything.
- **Forgetting that `get` is a use.** A successful `get` must move the node to the most recent end, or the wrong key gets evicted later.
- **Setting `random` while creating the copies.** The node `random` points to may not have a copy yet. Create every copy first, then wire the pointers.

## Self-check

1. Why does an LRU cache need a doubly linked list, not a singly linked one?
2. Why does each node in the list store its key and not only its value?
3. What do the `head` and `tail` sentinels save you from?
4. In the two-pass copy of a list with `random` pointers, why can't you set `random` in the first pass?
5. What are the time cost of `get` and `put`, and the space cost of the whole cache?

<details>
<summary>Answers</summary>

1. Both `get` and eviction remove a node you already hold from the middle or the front of the list. That needs the node's predecessor. With `prev` pointers it's one step; a singly linked list would have to walk from the head, which is O(n).
2. Eviction finds the least recently used node through the list, not through the map. To delete its map entry too, you need its key, and the node is the only thing that has it.
3. Special cases at the ends. With sentinels, every real node has a real `prev` and `next`, so inserting before `tail` and unlinking any node work the same way whether the list is empty, has one node, or the node is first or last.
4. `random` can point to a node further along the list that hasn't been copied yet, so there's nothing to point the copy at. After the first pass, every node has a copy in the map.
5. O(1) time each (one map lookup plus a constant number of pointer changes), and O(capacity) space for the map and the nodes.

</details>

## Related

- [Linked lists](linked-lists.md): doubly linked lists and sentinel nodes.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): O(1) average lookup, the other half of the pattern.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `dict`, `Map` and their insertion order.
- [Caching basics](../../backend/04-caching/caching-basics.md): LRU, LFU and the other eviction policies in real caches.

## References

- [collections.OrderedDict (Python docs)](https://docs.python.org/3/library/collections.html#collections.OrderedDict): `move_to_end()`, `popitem(last=False)`, and recipes for LRU caches.
- [Lib/collections/\_\_init\_\_.py (CPython)](https://github.com/python/cpython/blob/main/Lib/collections/__init__.py): the comments in the pure-Python `OrderedDict` describe a dict mapping keys to links in a circular doubly linked list with a sentinel.
- [functools.lru_cache (Python docs)](https://docs.python.org/3/library/functools.html#functools.lru_cache): a ready-made LRU cache for function calls.
- [Lib/functools.py (CPython)](https://github.com/python/cpython/blob/main/Lib/functools.py): the pure-Python `lru_cache` keeps its entries in a circular doubly linked list next to a dict.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): keys are iterated in insertion order.
