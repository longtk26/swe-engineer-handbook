---
title: Binary trees and traversals
track: dsa
section: 08-trees
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Binary trees and traversals

> **TL;DR:** A binary tree is a set of nodes where each node holds a value and points to at most two children, `left` and `right`, with one root at the top. You visit every node either depth-first (go all the way down one side before the other) or breadth-first (row by row). Depth-first comes in three orders, set by when you handle the node: **pre-order** (node, left, right), **in-order** (left, node, right) and **post-order** (left, right, node). Breadth-first is **level order**, done with a queue. Every traversal is O(n) time; the extra space is the tree's height for depth-first and its widest level for breadth-first.

## Why it matters

Trees hold anything with a hierarchy: folders on a disk, the HTML of a web page, the syntax of a program, an organisation chart. Search trees and heaps are binary trees with a rule on top. In interviews, trees are the most common place where recursion is the natural answer, and almost every tree problem is a traversal with a little work done at each node. Choosing the right order (do you need the children's answers first, or the parent's?) is most of the solution.

## How it works

### The words

| Word | Meaning |
|---|---|
| Root | The top node; it has no parent |
| Child, parent | A node's `left` and `right` are its children; it is their parent |
| Leaf | A node with no children |
| Subtree | A node together with everything below it. Each child is the root of its own subtree |
| Depth of a node | How far it is from the root. Counted in nodes, the root has depth 1; counted in edges, 0. Problems say which |
| Height of a tree | The depth of its deepest node: 1 for a lone root, 0 for an empty tree, counted in nodes |
| Level | All the nodes at the same depth |

A tree of n nodes has n − 1 edges, because every node except the root has exactly one link to its parent.

### Shape decides the cost

Many costs below depend on the height `h`, and the same n nodes can make very different heights:

| Shape | What it looks like | Height |
|---|---|---|
| Balanced | The two sides of every node have about the same height | about log₂ n |
| Complete | Every level full except maybe the last, which fills from the left | ⌊log₂ n⌋ + 1 |
| Skewed (degenerate) | Every node has one child: a linked list in disguise | n |

So "O(h)" means O(log n) for a balanced tree but O(n) for a skewed one. When you give a complexity, say which.

### Depth-first: three orders

A depth-first traversal goes down one side as far as it can before it comes back up and tries the other side. The code is the same for all three orders; only the line that handles the node moves:

![A binary tree with root 1, children 2 and 3, 2's children 4 and 5, and 6 as the right child of 3, with the order each traversal visits the nodes in](diagrams/traversal-orders.drawio.svg)

Notice that pre-order starts with the root and post-order ends with it, while in-order puts the root between its left and right subtrees.

| Order | Visit | Use it when |
|---|---|---|
| Pre-order | node, left, right | The node's work comes first and its children need it: copying a tree, serialising it, passing a value down (a depth, a running sum) |
| In-order | left, node, right | The left-to-right order matters. On a binary search tree it gives the values sorted |
| Post-order | left, right, node | The node needs its children's answers: height, size, "is this subtree balanced", deleting a tree |

### Breadth-first: level order

A breadth-first traversal visits the root, then all the nodes one step down, then two steps down, left to right. It uses a **queue** (first in, first out): take a node from the front, then add its children to the back. Children join after every node already waiting, so a whole level is handled before the next one starts.

To know where one level ends, read the queue's length before handling it: exactly that many nodes belong to the current level, and everything added meanwhile belongs to the next. Level order fits "per level" questions (the largest value on each level, the rightmost node of each level) and "nearest" questions (the closest leaf to the root), because it reaches shallow nodes first.

### Recursion or your own stack

Recursion uses the call stack to remember where to come back to. You can do the same with an explicit stack, which avoids the recursion limit on deep trees:

- **Pre-order:** push the root; then pop a node, handle it, and push its right child before its left child, so the left one comes off first.
- **In-order:** walk left as far as possible, pushing each node; pop one and handle it, then move to its right child and repeat.
- **Post-order** is the fiddliest without recursion. An easy route: do a pre-order that visits right before left (node, right, left), then reverse the result to get left, right, node.

### Building a tree from two traversals

One traversal of values alone can't pin down a tree: the pre-order `[1, 2]` fits both "2 is the left child of 1" and "2 is the right child of 1". Pre-order together with in-order can, when the values are all different:

1. The first value of the pre-order is the root.
2. Find it in the in-order. Everything to its left is the left subtree, everything to its right the right subtree. That also gives the left subtree's size, `k`.
3. In the pre-order, the root is followed by the `k` values of the left subtree, then the right subtree's values. Rebuild each side the same way.

With the tree in the diagram: the pre-order `1 2 4 5 3 6` says the root is 1. In the in-order `4 2 5 1 3 6`, 1 splits off `4 2 5` on the left and `3 6` on the right, so the left subtree's pre-order is `2 4 5` and the right one's is `3 6`. Repeat inside each. Finding the root in the in-order by scanning costs O(n) each time, O(n²) on a skewed tree; a hash map from value to in-order position makes each lookup O(1) and the whole build O(n).

### Serialising: writing a tree as text

To save a tree or send it somewhere, write it as a string that can be turned back into the same tree:

- **Pre-order with null markers:** write each node's value and a marker such as `#` for every missing child. The tree in the diagram becomes `1,2,4,#,#,5,#,#,3,#,6,#,#`. The markers say where each subtree ends, so one traversal is enough. To rebuild, read the tokens in the same order: a value makes a node whose left subtree is built from the next tokens, then its right subtree; a `#` means "nothing here".
- **Level order with nulls** is the format LeetCode uses in its examples: `[1, 2, 3, 4, 5, null, 6]`. Missing children are written as `null` while later nodes still follow, and trailing nulls are dropped.

### What it costs

| Traversal | Time | Extra space |
|---|---|---|
| Depth-first (any order), recursive or with a stack | O(n): each node is visited once | O(h): the stack holds one path from the root. O(log n) balanced, O(n) skewed |
| Breadth-first with a queue | O(n) | O(w), where w is the widest level: up to about n / 2 for the last level of a complete tree |

## In practice

The node type, as LeetCode and most interview platforms define it, and the tree from the diagram:

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

#       1
#      / \
#     2   3
#    / \   \
#   4   5   6
root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3, None, TreeNode(6)))
```

```typescript
class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

const root = new TreeNode(1, new TreeNode(2, new TreeNode(4), new TreeNode(5)),
                             new TreeNode(3, null, new TreeNode(6)));
```

**The three depth-first orders in one function.** Where the line that records the node sits decides the order.

```python
def traverse(node, pre, ino, post):
    if node is None:
        return
    pre.append(node.val)                 # before both children: pre-order
    traverse(node.left, pre, ino, post)
    ino.append(node.val)                 # between them: in-order
    traverse(node.right, pre, ino, post)
    post.append(node.val)                # after both: post-order

pre, ino, post = [], [], []
traverse(root, pre, ino, post)
print(pre, ino, post)  # [1, 2, 4, 5, 3, 6] [4, 2, 5, 1, 3, 6] [4, 5, 2, 6, 3, 1]
```

```typescript
function traverse(node: TreeNode | null, pre: number[], ino: number[], post: number[]): void {
  if (!node) return;
  pre.push(node.val);                    // before both children: pre-order
  traverse(node.left, pre, ino, post);
  ino.push(node.val);                    // between them: in-order
  traverse(node.right, pre, ino, post);
  post.push(node.val);                   // after both: post-order
}

const pre: number[] = [], ino: number[] = [], post: number[] = [];
traverse(root, pre, ino, post);
console.log(pre.join(" "), "|", ino.join(" "), "|", post.join(" "));
// 1 2 4 5 3 6 | 4 2 5 1 3 6 | 4 5 2 6 3 1
```

**Pre-order and in-order with your own stack.**

```python
def preorder_iter(root):
    out, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.right:
            stack.append(node.right)     # pushed first, so it comes off after the left
        if node.left:
            stack.append(node.left)
    return out

def inorder_iter(root):
    out, stack, node = [], [], root
    while stack or node:
        while node:                      # go as far left as possible
            stack.append(node)
            node = node.left
        node = stack.pop()               # the leftmost node not handled yet
        out.append(node.val)
        node = node.right                # then everything to its right
    return out

print(preorder_iter(root), inorder_iter(root))  # [1, 2, 4, 5, 3, 6] [4, 2, 5, 1, 3, 6]
```

```typescript
function preorderIter(root: TreeNode | null): number[] {
  const out: number[] = [];
  const stack: TreeNode[] = root ? [root] : [];
  while (stack.length > 0) {
    const node = stack.pop()!;
    out.push(node.val);
    if (node.right) stack.push(node.right);   // pushed first, so it comes off after the left
    if (node.left) stack.push(node.left);
  }
  return out;
}

function inorderIter(root: TreeNode | null): number[] {
  const out: number[] = [];
  const stack: TreeNode[] = [];
  let node = root;
  while (stack.length > 0 || node) {
    while (node) {                            // go as far left as possible
      stack.push(node);
      node = node.left;
    }
    node = stack.pop()!;                      // the leftmost node not handled yet
    out.push(node.val);
    node = node.right;                        // then everything to its right
  }
  return out;
}

console.log(preorderIter(root).join(" "), "|", inorderIter(root).join(" ")); // 1 2 4 5 3 6 | 4 2 5 1 3 6
```

**Level by level: the largest value on each level.** Reading the queue's length first separates the levels.

```python
from collections import deque

def largest_per_level(root):
    out, queue = [], deque([root] if root else [])
    while queue:
        best = float("-inf")
        for _ in range(len(queue)):      # exactly the nodes of this level
            node = queue.popleft()
            best = max(best, node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        out.append(best)
    return out

print(largest_per_level(root))  # [1, 3, 6]
```

TypeScript has no queue type. An array with a `head` index works: reading `queue[head++]` takes from the front in O(1), whereas `shift()` moves every other item and costs O(n).

```typescript
function largestPerLevel(root: TreeNode | null): number[] {
  const out: number[] = [];
  const queue: TreeNode[] = root ? [root] : [];
  let head = 0;
  while (head < queue.length) {
    const end = queue.length;            // this level is queue[head..end)
    let best = -Infinity;
    for (; head < end; head++) {
      const node = queue[head];
      best = Math.max(best, node.val);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    out.push(best);
  }
  return out;
}

console.log(largestPerLevel(root).join(" ")); // 1 3 6
```

**Serialising in pre-order with null markers.**

```python
def serialize(root) -> str:
    out = []

    def go(node):
        if node is None:
            out.append("#")              # the marker says "this subtree ends here"
            return
        out.append(str(node.val))
        go(node.left)
        go(node.right)

    go(root)
    return ",".join(out)

print(serialize(root))  # 1,2,4,#,#,5,#,#,3,#,6,#,#
```

```typescript
function serialize(root: TreeNode | null): string {
  const out: string[] = [];
  const go = (node: TreeNode | null): void => {
    if (!node) {
      out.push("#");                     // the marker says "this subtree ends here"
      return;
    }
    out.push(String(node.val));
    go(node.left);
    go(node.right);
  };
  go(root);
  return out.join(",");
}

console.log(serialize(root)); // 1,2,4,#,#,5,#,#,3,#,6,#,#
```

## Pitfalls

- **Forgetting the empty tree.** Every recursive function needs `if node is None` first, and a breadth-first search must not put `None` in the queue when the root is empty.
- **Mixing up depth counted in nodes and in edges.** "Maximum depth" usually counts nodes (a lone root has depth 1); "diameter" usually counts edges (a lone root has diameter 0). Read the examples to see which one is meant.
- **Popping the front of a list.** `list.pop(0)` in Python and `shift()` in JavaScript move every other item, so a breadth-first search turns into O(n²). Use `collections.deque`, or an array with a head index.
- **Treating the level-order format as a heap array.** The children of position `i` are at `2i + 1` and `2i + 2` only in a complete tree. In LeetCode's format, the children of missing nodes are left out, so later positions shift. Build the tree with a queue instead.
- **Recursing on a very deep tree.** A skewed tree of 10⁴ nodes is 10⁴ calls deep, past Python's default limit of 1,000 frames. Use your own stack when the height can be large.

## Self-check

1. You need each node's subtree size before you can handle the node. Which depth-first order do you use, and why?
2. A tree has 1,000 nodes. What is the most and the least extra space a recursive depth-first traversal can need?
3. In a level-order traversal, how do you know which nodes belong to the current level?
4. Why can't a pre-order list of values alone rebuild a tree, and what two fixes make it possible?
5. Pre-order is `5 3 1 4 8 9`, in-order is `1 3 4 5 8 9`. What is the root's left subtree?

<details>
<summary>Answers</summary>

1. Post-order: it handles a node after both of its subtrees, so their sizes are known when you get to it.
2. The stack holds one root-to-node path, so it is as deep as the tree: about 10 frames (log₂ 1000) for a balanced tree, 1,000 for a skewed one.
3. Read the queue's length before handling the level. Exactly that many nodes are on the current level; the children you add meanwhile wait behind them for the next round.
4. Values alone don't say where one subtree ends and the next begins: `[1, 2]` could have 2 on the left or the right. Either add a marker for each missing child, or add a second traversal (in-order) that says which values lie left and right of each root.
5. The root is 5, the first in pre-order. In the in-order, `1 3 4` come before 5, so the left subtree holds 1, 3 and 4, with 3 as its root (the next value in pre-order) and 1 and 4 as 3's children.

</details>

## Related

- [Binary search trees](binary-search-trees.md): binary trees ordered so that in-order gives sorted values.
- [Recursion on trees](recursion-on-trees.md): what each call passes down and returns up, built on these traversals.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): why a recursive traversal uses O(h) space, and the depth limits.
- [Stacks](../05-stack/stacks.md): the last-in, first-out structure behind iterative depth-first traversal.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `collections.deque`, and a queue with a head index in TypeScript.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the value-to-position map that makes building a tree from two traversals O(n).
- [Tries](../09-tries/tries.md): a tree with one child per letter, for words and prefixes.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): a complete binary tree stored in an array, ordered parent before child.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): the same two searches on graphs with cycles, which need a visited set.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): what makes a graph a tree.

## References

- [MIT 6.006 Lecture 6: Binary Trees, Part 1](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-6-binary-trees-part-1/): binary tree terms, moving around a tree, and inserting and deleting nodes, with video and transcript.
- [collections.deque (Python docs)](https://docs.python.org/3/library/collections.html#collections.deque): appends and pops at both ends in O(1), the queue for breadth-first search.
