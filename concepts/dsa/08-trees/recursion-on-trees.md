---
title: Recursion on trees
track: dsa
section: 08-trees
group: Pattern
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Recursion on trees

> **TL;DR:** A tree is a node plus two smaller trees, so most tree problems are one recursive function: handle the empty tree, call yourself on the two children, and combine. Before writing it, answer two questions. What does each call **receive** from its parent (a depth, the largest value so far, the range a BST value must fall in)? And what does it **return** to its parent (a height, a size, "is this subtree valid")? When the answer for the whole tree is not what a call returns, such as the longest path that bends through a node, keep a **global best** that every call updates. Each node is handled once: O(n) time and O(h) stack space.

## Why it matters

The same few shapes solve a large share of tree interview problems: maximum depth, balanced tree, diameter, same tree, good nodes, BST validation, maximum path sum. Once you can say "this one passes the maximum down" or "this one returns the height up and keeps the best diameter on the side", the code is a few lines. Getting the shape wrong leads to the common failures: recomputing heights at every node (up to O(n²)), or returning a value the parent can't use.

## How it works

### The template

Every recursive tree function has the same three parts:

1. **Base case:** the empty tree (`None`/`null`). Decide what it returns: 0 for a height or a sum, `True` for "is valid", `−∞` for a maximum.
2. **Recurse:** call the function on `node.left` and `node.right`, giving each one what it needs from above.
3. **Combine:** build this node's answer from its own value, what it received and what the children returned.

Trust the recursive calls: assume they return the right answer for their subtrees, and only check that the combine step is right for one node. This is the same "trust the smaller call" idea as any recursion.

### Returning values up

When a node's answer depends on its subtrees, each call returns that answer, and the work happens after both children return (post-order):

| Question | Each call returns | Combine |
|---|---|---|
| Height (maximum depth) | the subtree's height | `1 + max(left, right)` |
| Size, or sum of values | the subtree's count or sum | `1 + left + right`, `val + left + right` |
| Are two trees the same? | true or false for this pair of subtrees | values equal and both pairs of children the same |
| Is it balanced? | the height, or −1 for "already unbalanced" | −1 if a child gave −1 or the heights differ by more than 1 |

### Passing state down

When a node's answer depends on its ancestors, the parent hands it down as an argument, and the work happens on the way in (pre-order):

| Question | Each call receives | It passes to its children |
|---|---|---|
| Depth of each node | its depth | `depth + 1` |
| Is this node "good" (nothing bigger above it)? | the largest value on the path so far | `max(so_far, val)` |
| Root-to-leaf path sums | the sum from the root to the parent | `so_far + val` |
| Is this a valid BST? | the range `(low, high)` its value must fall in | `(low, val)` to the left, `(val, high)` to the right |

![The same tree twice: on the left each node's depth, passed down from its parent; on the right each node's height, returned up from its children](diagrams/pass-down-return-up.drawio.svg)

Notice the arrows: depth flows down from the root, so each node knows it on arrival; height flows up from the leaves, so a node knows it only after its children return. Both views give the tree's depth, 4: the deepest node's depth, or the root's height.

Many functions do both: they receive something from above and return something up. Counting root-to-leaf paths with a given sum receives the running sum and returns how many matching paths are below.

### A global best: when the answer isn't what you return

Some answers are about a path that **bends** through a node, using both of its children: the diameter (the longest path between any two nodes) or the maximum path sum. The parent can't use a bent path, because a path can't pass through the node, go down both sides and also continue up to the parent. So each call does two different things:

- It **records** the best path that bends at this node, `left arm + node + right arm`, in a variable outside the recursion.
- It **returns** only the best single arm, `node + max(left arm, right arm)`, because that's the only kind of path its parent can extend.

![Maximum path sum on a tree with root 2, children −6 and 4, and leaves 7, 1, −3 and 5: each node returns its best single arm and records the best path that turns at it](diagrams/path-sum-global-best.drawio.svg)

Notice that the root returns 11 but records 12: the best path, 7 → −6 → 2 → 4 → 5, bends at the root and can't be returned to anyone. The arm from −3 is negative, so it counts as 0: a path is better off not taking it.

### Returning more than one thing

When the parent needs two facts, return both: a pair `(height, is_balanced)`, or fold one into the other with a sentinel, such as −1 for "unbalanced" in place of a height. Without that, the tempting fix is to call a separate `height()` function at every node, which walks the same subtrees again and again: O(n log n) on a balanced tree instead of O(n), and worse on deep ones.

### Two trees at once

To compare two trees, recurse on both together: `same(a, b)` checks the two roots, then calls `same(a.left, b.left)` and `same(a.right, b.right)`. The base cases handle the shapes: both empty is a match, exactly one empty is not. For "is `sub` a subtree of `root`", run that comparison from every node of `root`: O(m · n) in the worst case.

### What it costs, and how deep it goes

Each node is visited once with O(1) work, so these functions are O(n) time. The call stack holds one root-to-node path: O(h) space, which is O(log n) for a balanced tree and O(n) for a skewed one. Python stops at 1,000 nested calls by default and raises `RecursionError`; Node.js throws `RangeError: Maximum call stack size exceeded` after roughly ten thousand. For very deep trees, use your own stack and push `(node, state)` pairs, where `state` is what the call would have received.

## In practice

The examples use this tree. `TreeNode` is defined in [Binary trees and traversals](binary-trees-and-traversals.md).

```python
#         3
#        / \
#       2   5
#      / \    \
#     4   1    -1
#    /        /  \
#   1        2    3
root = TreeNode(3, TreeNode(2, TreeNode(4, TreeNode(1)), TreeNode(1)),
                   TreeNode(5, None, TreeNode(-1, TreeNode(2), TreeNode(3))))
```

```typescript
const root = new TreeNode(3,
  new TreeNode(2, new TreeNode(4, new TreeNode(1)), new TreeNode(1)),
  new TreeNode(5, null, new TreeNode(-1, new TreeNode(2), new TreeNode(3))));
```

**Returning up: the minimum depth (nodes on the shortest path from the root to a leaf).** A leaf is a node with no children, so a node with one child must go down that child; `1 + min(left, right)` would take the empty side and return 2 here.

```python
def min_depth(node) -> int:
    if node is None:
        return 0
    if node.left is None:                # only one way down
        return 1 + min_depth(node.right)
    if node.right is None:
        return 1 + min_depth(node.left)
    return 1 + min(min_depth(node.left), min_depth(node.right))

print(min_depth(root))  # 3: the path 3 → 2 → 1
```

```typescript
function minDepth(node: TreeNode | null): number {
  if (!node) return 0;
  if (!node.left) return 1 + minDepth(node.right);     // only one way down
  if (!node.right) return 1 + minDepth(node.left);
  return 1 + Math.min(minDepth(node.left), minDepth(node.right));
}

console.log(minDepth(root)); // 3
```

**Down and up together: how many root-to-leaf paths add up to `target`.** The running sum goes down; the count comes back up.

```python
def count_paths(node, target, so_far=0) -> int:
    if node is None:
        return 0
    so_far += node.val                   # received from above, plus this node
    if node.left is None and node.right is None:
        return 1 if so_far == target else 0
    return count_paths(node.left, target, so_far) + count_paths(node.right, target, so_far)

print(count_paths(root, 10), count_paths(root, 6))  # 2 1
```

```typescript
function countPaths(node: TreeNode | null, target: number, soFar = 0): number {
  if (!node) return 0;
  soFar += node.val;                                   // received from above, plus this node
  if (!node.left && !node.right) return soFar === target ? 1 : 0;
  return countPaths(node.left, target, soFar) + countPaths(node.right, target, soFar);
}

console.log(countPaths(root, 10), countPaths(root, 6)); // 2 1
```

The two paths adding up to 10 are 3 → 2 → 4 → 1 and 3 → 5 → −1 → 3.

**A global best: the longest path whose nodes all hold the same value, counted in edges.** Each call returns its longest single arm of equal values and records the path that bends at it.

```python
def longest_same_value_path(root) -> int:
    best = 0

    def arm(node) -> int:
        nonlocal best
        if node is None:
            return 0
        left, right = arm(node.left), arm(node.right)
        left = left + 1 if node.left and node.left.val == node.val else 0
        right = right + 1 if node.right and node.right.val == node.val else 0
        best = max(best, left + right)   # the path that bends here
        return max(left, right)          # only one arm can continue upwards

    arm(root)
    return best

#         7
#        / \
#       7   7
#      /     \
#     7       2
#    /
#   3
sevens = TreeNode(7, TreeNode(7, TreeNode(7, TreeNode(3))), TreeNode(7, None, TreeNode(2)))
print(longest_same_value_path(sevens))  # 3
```

```typescript
function longestSameValuePath(root: TreeNode | null): number {
  let best = 0;
  const arm = (node: TreeNode | null): number => {
    if (!node) return 0;
    let left = arm(node.left), right = arm(node.right);
    left = node.left && node.left.val === node.val ? left + 1 : 0;
    right = node.right && node.right.val === node.val ? right + 1 : 0;
    best = Math.max(best, left + right);   // the path that bends here
    return Math.max(left, right);          // only one arm can continue upwards
  };
  arm(root);
  return best;
}

const sevens = new TreeNode(7, new TreeNode(7, new TreeNode(7, new TreeNode(3))),
                               new TreeNode(7, null, new TreeNode(2)));
console.log(longestSameValuePath(sevens)); // 3
```

The path is the four 7s: the lowest one, its parent, the root and the root's right child. It bends at the root.

**Without recursion: the same path count with your own stack.** Each entry carries what the call would have received.

```python
def count_paths_iter(root, target) -> int:
    count, stack = 0, [(root, 0)] if root else []
    while stack:
        node, so_far = stack.pop()
        so_far += node.val
        if node.left is None and node.right is None:
            count += so_far == target
        for child in (node.left, node.right):
            if child:
                stack.append((child, so_far))
    return count

print(count_paths_iter(root, 10))  # 2
```

```typescript
function countPathsIter(root: TreeNode | null, target: number): number {
  let count = 0;
  const stack: [TreeNode, number][] = root ? [[root, 0]] : [];
  while (stack.length > 0) {
    const [node, before] = stack.pop()!;
    const soFar = before + node.val;
    if (!node.left && !node.right && soFar === target) count++;
    if (node.left) stack.push([node.left, soFar]);
    if (node.right) stack.push([node.right, soFar]);
  }
  return count;
}

console.log(countPathsIter(root, 10)); // 2
```

## Pitfalls

- **Returning the bent path to the parent.** A call that returns `left + node + right` lets its parent build a "path" that goes down both sides and up, which isn't a path. Record the bent value in the global best; return one arm.
- **Keeping negative arms.** In a maximum path sum, an arm with a negative sum only lowers the total. Take `max(arm, 0)` before adding it.
- **Treating a missing child as a leaf.** For minimum depth or root-to-leaf sums, a node with one child is not a leaf. Check `left is None and right is None`, not just one side.
- **Calling a helper that walks the subtree at every node.** Calling `height(node)` inside a recursion that already visits every node can cost O(n²), for example a diameter computed that way on a skewed tree. Return the height from the same recursion instead.
- **Forgetting `nonlocal`.** In Python, `best = max(best, …)` inside a nested function makes `best` a new local variable unless you declare `nonlocal best` (or keep it in a list or an attribute).
- **Sharing a mutable path between branches.** If you pass a list of the nodes on the path down and append to it, remove the item again before returning (or pass a copy), or the right subtree sees the left subtree's nodes.

## Self-check

1. For "count the nodes that are bigger than every node above them", what does each call receive, and what does it return?
2. Why does the diameter need a variable outside the recursion, when the height doesn't?
3. A function computes the diameter as the largest `height(left) + height(right)` over all nodes, calling a `height` function that walks the whole subtree each time. What does it cost on a skewed tree, and how do you fix it?
4. In the maximum path sum, a node's left arm is −4 and its right arm is 6. Its value is 1. What does it return, and what does it record?
5. A tree can be 10⁵ levels deep. What changes in your code?

<details>
<summary>Answers</summary>

1. It receives the largest value on the path above it. It returns the count of such nodes in its subtree: 1 if its own value is bigger than what it received, plus the counts returned by its two children, which receive `max(received, value)`.
2. The diameter through a node uses both of its subtrees, but its parent can only extend one arm, so the call must return the height (one arm) and can't also return the bent path. The bent paths are compared in a variable that lives outside. The height is exactly what the parent needs, so it can simply be returned.
3. Every call to `height` walks its whole subtree. On a skewed tree, the node at depth d (counting the root as 0) has a subtree of n − d nodes, so the total is about n²/2: O(n²). Let one recursion return the height and record `left + right` in a global best as it goes: O(n).
4. Negative arms count as 0. It returns 1 + max(0, 6) = 7 and records 1 + 0 + 6 = 7 as the best path bending at this node.
5. Recursion would need 10⁵ nested calls, past Python's limit and close to Node's. Use your own stack of `(node, state)` pairs, or a breadth-first queue when the order allows it.

</details>

## Related

- [Binary trees and traversals](binary-trees-and-traversals.md): the pre-order and post-order traversals that passing down and returning up are built on.
- [Binary search trees](binary-search-trees.md): validation by passing bounds down.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): base cases, trusting the smaller call, and the recursion limit.
- [Stacks](../05-stack/stacks.md): replacing the call stack with your own when a tree is too deep.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): why recomputing heights at every node turns O(n) into O(n²).

## References

- [MIT 6.006 Lecture 7: Binary Trees, Part 2: AVL](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-7-binary-trees-part-2-avl/): subtree augmentation, keeping a value such as a subtree's size or height at each node, computed from its children.
- [sys.setrecursionlimit (Python docs)](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit): the default limit on nested calls, and why raising it too far can crash the interpreter.
- [InternalError: too much recursion (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors/Too_much_recursion): the error a JavaScript engine raises when recursion runs too deep, and the missing base case behind it.
