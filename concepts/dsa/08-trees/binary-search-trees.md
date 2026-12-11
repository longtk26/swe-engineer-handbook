---
title: Binary search trees
track: dsa
section: 08-trees
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Binary search trees

> **TL;DR:** A binary search tree (BST) is a binary tree where, at every node, **all** the values in the left subtree are smaller and **all** the values in the right subtree are bigger. That rule lets search, insert and delete walk one path from the root, so each costs O(h), the tree's height: O(log n) when it is balanced, O(n) when it has decayed into a chain. An in-order traversal visits the values in sorted order. To check that a tree is a BST, pass down the range each node's value must fall in, not just compare it with its parent.

## Why it matters

A sorted array finds a value in O(log n) with [binary search](../06-binary-search/binary-search.md), but inserting or deleting shifts items and costs O(n). A hash map inserts in O(1) but has no order: it can't give you "the smallest key above 40" or "every key between 10 and 20". A balanced BST does all of these in O(log n), which is why the ordered maps and sets in standard libraries, such as Java's `TreeMap`, are balanced search trees. In interviews, BST problems test whether you use the ordering: walk one side instead of searching both, read values in sorted order with an in-order traversal, and validate with bounds.

## How it works

### The rule covers whole subtrees

For every node, everything on its left is smaller and everything on its right is bigger. It is not enough that each child is on the correct side of its parent: a value deep in the left subtree must also be smaller than every ancestor it sits to the left of. Most BSTs in interviews hold distinct values; when duplicates are allowed, pick a side for them (say, right) and use it everywhere.

So each node has an **allowed range**, set by its ancestors: going left lowers the upper bound to the parent's value, going right raises the lower bound.

![A BST with root 8, children 4 and 12, then 2, 6, 10 and 14, and 7 as the right child of 6; each node shows the open range its value must fall in](diagrams/bst-bounds.drawio.svg)

Notice that 7 must be bigger than 6, its parent, and also smaller than 8, a bound it inherits from two levels up. Checking only parent and child would accept any value above 6 there, even 9.

### Search, insert, delete

All three walk down one path, choosing a side at each node by comparing values:

| Operation | How | Cost |
|---|---|---|
| Search for `x` | At each node: equal, found; smaller, go left; bigger, go right. Falling off the tree means `x` isn't there | O(h) |
| Insert `x` | Search for `x`; where the search falls off the tree, hang a new leaf | O(h) |
| Delete a leaf | Remove it | O(h) to find it |
| Delete a node with one child | Link its parent straight to that child | O(h) |
| Delete a node with two children | Replace its value with its **in-order successor** (the smallest value in its right subtree: go right once, then left as far as possible), then delete that successor node, which has no left child | O(h) |
| Smallest / largest | Go left (or right) until there is no child | O(h) |
| Next bigger value than `x` (successor) | Walk down; each time you go left, the node you leave is a candidate | O(h) |
| All values in sorted order | In-order traversal | O(n) |

### Height is everything

Every operation above is O(h). If values arrive in random order, the height stays small: about 3 log₂ n on average. If they arrive **sorted**, each new value becomes the right child of the last one, and the tree is a chain with h = n: every operation is O(n), no better than a linked list.

**Self-balancing** BSTs fix this by restructuring the tree with small "rotations" after inserts and deletes, keeping the height at O(log n) whatever the order:

- **AVL trees** keep the two subtree heights of every node within 1 of each other.
- **Red-black trees** colour each node red or black so that no path from the root down to a leaf is more than twice as long as any other; Java's `TreeMap` is one.

You almost never write a balanced tree in an interview, but you should say when your BST's cost depends on it being balanced. Python and JavaScript have no balanced BST in the standard library; in an interview, a sorted list with `bisect` (Python) or a heap often covers the same need.

### In-order gives sorted order

In-order visits the left subtree, then the node, then the right subtree. In a BST that means everything smaller, then the node, then everything bigger, at every level, so the values come out sorted. This answers many BST problems directly:

- **The k-th smallest value:** traverse in-order and stop at the k-th value, O(h + k).
- **Is it a valid BST?** The in-order values must be strictly increasing; compare each one with the one before.
- **The two values that were swapped by mistake:** they are the places where the in-order sequence goes down.

### Validating with bounds

The other way to validate passes the allowed range down, as in the diagram:

1. Start at the root with the range (−∞, +∞).
2. A node is fine when `low < value < high`.
3. Check the left child with the range (low, value) and the right child with (value, high).

Each node is checked once: O(n) time, O(h) space. Use real infinities (`float("inf")`, `Infinity`) or `None`/`null` for "no bound", not the largest integer: a node could hold exactly that value.

### Using the order to skip subtrees

The rule tells you which side can't contain what you're looking for, so you can skip it:

- **Lowest common ancestor of `p` and `q`:** start at the root. If both are smaller, go left; if both are bigger, go right. The first node where they split (one on each side, or one of them is the node) is the answer. O(h), no need to search both sides.
- **Range queries** ("sum or list every value between `lo` and `hi`"): when a node is below `lo`, its whole left subtree is too, so skip it; the same on the right above `hi`.

## In practice

The node type and a BST built by inserting values one by one. `TreeNode` is defined in [Binary trees and traversals](binary-trees-and-traversals.md).

**Search and insert, walking down one path.**

```python
def search(root, target):
    node = root
    while node and node.val != target:
        node = node.left if target < node.val else node.right
    return node                          # None when target isn't in the tree

def insert(root, val):
    if root is None:
        return TreeNode(val)
    node = root
    while True:
        if val < node.val:
            if node.left is None:
                node.left = TreeNode(val)
                return root
            node = node.left
        elif val > node.val:
            if node.right is None:
                node.right = TreeNode(val)
                return root
            node = node.right
        else:
            return root                  # already there: a set keeps one copy

root = None
for v in [8, 4, 12, 2, 6, 10, 14, 7]:   # the tree in the diagram
    root = insert(root, v)
print(search(root, 7).val, search(root, 9))  # 7 None
```

```typescript
function search(root: TreeNode | null, target: number): TreeNode | null {
  let node = root;
  while (node && node.val !== target) node = target < node.val ? node.left : node.right;
  return node;                           // null when target isn't in the tree
}

function insert(root: TreeNode | null, val: number): TreeNode {
  if (!root) return new TreeNode(val);
  let node = root;
  while (true) {
    if (val < node.val) {
      if (!node.left) { node.left = new TreeNode(val); return root; }
      node = node.left;
    } else if (val > node.val) {
      if (!node.right) { node.right = new TreeNode(val); return root; }
      node = node.right;
    } else {
      return root;                       // already there: a set keeps one copy
    }
  }
}

let root: TreeNode | null = null;
for (const v of [8, 4, 12, 2, 6, 10, 14, 7]) root = insert(root, v);   // the tree in the diagram
console.log(search(root, 7)?.val, search(root, 9)); // 7 null
```

**The successor: the smallest value bigger than `x`.** Going left means the node you leave is bigger than `x`, so it is the best candidate so far.

```python
def successor(root, x):
    best, node = None, root
    while node:
        if node.val > x:
            best = node.val              # a candidate; something smaller may be on the left
            node = node.left
        else:
            node = node.right            # too small: the answer is on the right
    return best

print(successor(root, 7), successor(root, 9), successor(root, 14))  # 8 10 None
```

```typescript
function successor(root: TreeNode | null, x: number): number | null {
  let best: number | null = null;
  let node = root;
  while (node) {
    if (node.val > x) {
      best = node.val;                   // a candidate; something smaller may be on the left
      node = node.left;
    } else {
      node = node.right;                 // too small: the answer is on the right
    }
  }
  return best;
}

console.log(successor(root, 7), successor(root, 9), successor(root, 14)); // 8 10 null
```

**Sum of the values in a range, skipping subtrees that can't hold any.**

```python
def range_sum(node, lo, hi) -> int:
    if node is None:
        return 0
    if node.val < lo:                    # node and its whole left side are too small
        return range_sum(node.right, lo, hi)
    if node.val > hi:                    # node and its whole right side are too big
        return range_sum(node.left, lo, hi)
    return node.val + range_sum(node.left, lo, hi) + range_sum(node.right, lo, hi)

print(range_sum(root, 5, 11))  # 31: 6 + 7 + 8 + 10
```

```typescript
function rangeSum(node: TreeNode | null, lo: number, hi: number): number {
  if (!node) return 0;
  if (node.val < lo) return rangeSum(node.right, lo, hi);   // node and its left side are too small
  if (node.val > hi) return rangeSum(node.left, lo, hi);    // node and its right side are too big
  return node.val + rangeSum(node.left, lo, hi) + rangeSum(node.right, lo, hi);
}

console.log(rangeSum(root, 5, 11)); // 31
```

**Sorted order from an in-order generator.** A generator produces values one at a time, so a caller that only needs the first few stops early.

```python
def in_order(node):
    if node:
        yield from in_order(node.left)
        yield node.val
        yield from in_order(node.right)

print(list(in_order(root)))  # [2, 4, 6, 7, 8, 10, 12, 14]
```

```typescript
function* inOrder(node: TreeNode | null): Generator<number> {
  if (!node) return;
  yield* inOrder(node.left);
  yield node.val;
  yield* inOrder(node.right);
}

console.log([...inOrder(root)].join(" ")); // 2 4 6 7 8 10 12 14
```

## Pitfalls

- **Checking each node only against its children.** A tree can pass every parent–child check and still break the rule further up, like a 9 in place of the 7 in the diagram. Pass the range down, or check that the in-order sequence increases.
- **Using the integer limits as "no bound".** If a node holds −2³¹ or 2³¹ − 1, a check like `value > -2**31` fails on a valid tree. Use infinities or `None`/`null`.
- **Forgetting about duplicates.** Decide whether equal values are allowed and on which side, and make the checks strict (`<`) or not to match.
- **Assuming O(log n).** A BST built from sorted input is a chain. Say "O(h)" and note that it's O(log n) only when the tree is balanced.
- **Searching both sides.** Problems on a BST, such as the lowest common ancestor, usually want you to go down one side only. Searching both sides works, but throws away the reason the input is a BST.

## Self-check

1. In the diagram's tree, which range must a new left child of 10 fall in?
2. Why does checking `left.val < node.val < right.val` at every node fail to validate a BST? Give a small tree it wrongly accepts.
3. You insert 1, 2, 3, …, 1000 in that order into a plain BST. What does the tree look like, and what does a search cost?
4. How do you find the k-th smallest value, and why does it work?
5. How do you find the lowest common ancestor of two values in a BST without searching both sides?

<details>
<summary>Answers</summary>

1. Between 8 and 10: it is in the right subtree of 8 (so bigger than 8) and the left subtree of 10 (so smaller than 10). The only integer choice is 9.
2. The check only looks one level down. The tree `5` with left child `3`, and `3` with right child `7`, passes every parent–child check, but 7 sits in the left subtree of 5 and is bigger than 5.
3. A chain: each value is the right child of the one before, so the height is 1000 and a search can take 1000 steps, O(n).
4. Traverse in-order, counting the values, and stop at the k-th. In a BST, in-order visits the values from smallest to largest, so the k-th value visited is the k-th smallest.
5. Start at the root. If both values are smaller than the node, go left; if both are bigger, go right. Otherwise they lie on different sides (or one of them is this node), so this node is the lowest common ancestor.

</details>

## Related

- [Binary trees and traversals](binary-trees-and-traversals.md): the node type, and the in-order traversal that lists a BST in sorted order.
- [Recursion on trees](recursion-on-trees.md): passing bounds down and returning answers up, as in BST validation.
- [Binary search](../06-binary-search/binary-search.md): the same halving idea on a sorted array; a balanced BST is binary search made into a structure.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): O(1) lookup without order, the trade-off against a BST's O(log n) with order.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why O(h) can mean O(log n) or O(n).

## References

- [Binary Search Trees (Algorithms, 4th edition, Sedgewick and Wayne)](https://algs4.cs.princeton.edu/32bst/): search, insert, delete, in-order traversal and range search, with the average height of a random BST.
- [Balanced Search Trees (Algorithms, 4th edition, Sedgewick and Wayne)](https://algs4.cs.princeton.edu/33balanced/): 2-3 trees and red-black trees, which keep the height logarithmic.
- [MIT 6.006 Lecture 7: Binary Trees, Part 2: AVL](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-7-binary-trees-part-2-avl/): rotations and keeping a tree balanced.
- [TreeMap (Java SE 21 API)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html): a red-black tree map with guaranteed log(n) time for get, put and remove.
