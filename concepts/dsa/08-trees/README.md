---
title: 08 Trees
track: dsa
roadmap: https://neetcode.io/roadmap
---

# 08 Trees

Trees are where recursion becomes natural: solve the problem for the left and right subtrees, then combine. Knowing the traversal orders, and whether to pass information down or return it up, solves most tree problems.

<!-- Section diagram: to be added. -->

## Concepts

### Data structures

| Concept | Status | In one line |
|---|---|---|
| Binary trees and traversals | ⬜ not-started | How to visit every node in each order, recursively and with a stack or queue |
| Binary search trees | ⬜ not-started | A tree where left is smaller and right is bigger, and what that ordering lets you do |

### Patterns

| Concept | Status | In one line |
|---|---|---|
| Recursion on trees | ⬜ not-started | Decide what each call returns and what it receives, and most tree problems fall out |

## Problems

The NeetCode 150 problems for this topic, in NeetCode's order. Solve the **core** ones (●) before moving on; the others are extra practice. Write the key idea once you've solved a problem.

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Invert Binary Tree](https://leetcode.com/problems/invert-binary-tree/) | Easy | ● | DFS |  | ⬜ todo |
| 2 | [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) | Easy | ● | DFS returning height |  | ⬜ todo |
| 3 | [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/) | Easy |  | DFS returning height, global best |  | ⬜ todo |
| 4 | [Balanced Binary Tree](https://leetcode.com/problems/balanced-binary-tree/) | Easy |  | DFS returning height |  | ⬜ todo |
| 5 | [Same Tree](https://leetcode.com/problems/same-tree/) | Easy | ● | DFS on two trees |  | ⬜ todo |
| 6 | [Subtree of Another Tree](https://leetcode.com/problems/subtree-of-another-tree/) | Easy | ● | DFS with a same-tree check |  | ⬜ todo |
| 7 | [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) | Medium | ● | BST property |  | ⬜ todo |
| 8 | [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) | Medium | ● | BFS by level |  | ⬜ todo |
| 9 | [Binary Tree Right Side View](https://leetcode.com/problems/binary-tree-right-side-view/) | Medium |  | BFS by level |  | ⬜ todo |
| 10 | [Count Good Nodes in Binary Tree](https://leetcode.com/problems/count-good-nodes-in-binary-tree/) | Medium |  | DFS passing the maximum down |  | ⬜ todo |
| 11 | [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) | Medium | ● | BST bounds passed down |  | ⬜ todo |
| 12 | [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) | Medium | ● | In-order traversal |  | ⬜ todo |
| 13 | [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/) | Medium | ● | Traversal orders |  | ⬜ todo |
| 14 | [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/) | Hard | ● | DFS returning a value up, global best |  | ⬜ todo |
| 15 | [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/) | Hard | ● | Pre-order with null markers |  | ⬜ todo |

Problem status: ⬜ todo · 🟡 attempted · ✅ solved.

## Before this section

- [07 Linked List](../07-linked-list/): nodes joined by pointers: reversal, fast and slow pointers, and LRU caches.

## After this section

- [09 Tries](../09-tries/): prefix trees for words and prefixes.
