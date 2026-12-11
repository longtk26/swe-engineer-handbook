---
title: 08 Trees
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 08 Trees

Trees are where recursion becomes natural: solve the problem for the left and right subtrees, then combine. Knowing the traversal orders, and whether to pass information down or return it up, solves most tree problems.

![The same tree twice: on the left each node's depth, passed down from its parent; on the right each node's height, returned up from its children](diagrams/pass-down-return-up.drawio.svg)

Depth flows down from the root, so a node knows it when the call arrives; height flows up from the leaves, so a node knows it only after both children return. Deciding which way each piece of information travels is most of a tree solution.

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| [Binary trees and traversals](binary-trees-and-traversals.md) | 📝 draft | How to visit every node in each order, recursively and with a stack or queue |
| [Binary search trees](binary-search-trees.md) | 📝 draft | A tree where left is smaller and right is bigger, and what that ordering lets you do |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| [Recursion on trees](recursion-on-trees.md) | 📝 draft | Decide what each call returns and what it receives, and most tree problems fall out |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. The key idea is the one line to remember: read it after you've tried the problem, not before.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Invert Binary Tree](https://leetcode.com/problems/invert-binary-tree/) | Easy | ● | DFS | Swap each node's left and right child, then invert both subtrees; any traversal order works. Return the root. O(n) | ⬜ todo |
| 2 | [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) | Easy | ● | DFS returning height | An empty tree has depth 0; any other is 1 + the larger depth of its two subtrees. Counting levels with BFS works too | ⬜ todo |
| 3 | [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/) | Easy |  | DFS returning height, global best | Return each subtree's height up; at each node, left height + right height is the longest path bending there. Keep the largest in a global best | ⬜ todo |
| 4 | [Balanced Binary Tree](https://leetcode.com/problems/balanced-binary-tree/) | Easy |  | DFS returning height | Return the height, or −1 as soon as a subtree is unbalanced (heights differ by more than 1), so each node is visited once: O(n) | ⬜ todo |
| 5 | [Same Tree](https://leetcode.com/problems/same-tree/) | Easy | ● | DFS on two trees | Both empty: same. One empty or different values: not. Otherwise compare left with left and right with right | ⬜ todo |
| 6 | [Subtree of Another Tree](https://leetcode.com/problems/subtree-of-another-tree/) | Easy | ● | DFS with a same-tree check | Run the same-tree check from every node of root, O(m · n). Serialising both with null markers and searching one string in the other is O(m + n) | ⬜ todo |
| 7 | [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) | Medium | ● | BST property | Walk down from the root: both values smaller, go left; both bigger, go right. The first node where they split (or that is one of them) is the answer. O(h) | ⬜ todo |
| 8 | [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) | Medium | ● | BFS by level | BFS with a queue; read the queue's length before each level and pop exactly that many nodes into one list | ⬜ todo |
| 9 | [Binary Tree Right Side View](https://leetcode.com/problems/binary-tree-right-side-view/) | Medium |  | BFS by level | BFS by level and keep the last node of each level. Or DFS visiting right first, recording the first node seen at each new depth | ⬜ todo |
| 10 | [Count Good Nodes in Binary Tree](https://leetcode.com/problems/count-good-nodes-in-binary-tree/) | Medium |  | DFS passing the maximum down | DFS passing down the largest value on the path so far; a node is good when its value is at least that maximum | ⬜ todo |
| 11 | [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) | Medium | ● | BST bounds passed down | Pass down the open range (low, high) each value must fall in: left child gets (low, val), right child (val, high). Or check that in-order strictly increases | ⬜ todo |
| 12 | [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) | Medium | ● | In-order traversal | In-order visits a BST's values in sorted order; walk it with a stack and stop at the k-th value. O(h + k) | ⬜ todo |
| 13 | [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) | Medium | ● | Traversal orders | The first pre-order value is the root; its position in the in-order splits the left and right subtrees and gives the left size. A value → index map makes it O(n) | ⬜ todo |
| 14 | [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/) | Hard | ● | DFS returning a value up, global best | Each call returns its value + its better arm (negative arms count as 0) and records value + both arms in a global best, since a path bending here can't go up | ⬜ todo |
| 15 | [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/) | Hard | ● | Pre-order with null markers | Pre-order with a marker such as # for each missing child; deserialise by reading the tokens in the same order, a marker meaning "no node here" | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [07 Linked List](../07-linked-list/): nodes joined by pointers: reversal, fast and slow pointers, and LRU caches.

## After this section

- [09 Tries](../09-tries/): prefix trees for words and prefixes.
