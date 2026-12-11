---
title: Union-find
track: dsa
section: 12-graphs
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Union-find

> **TL;DR:** Union-find (also called a disjoint-set union, or DSU) keeps nodes in groups and answers "are a and b in the same group?". Each group is a tree of parent pointers, and its root names the group. `find(x)` follows parents up to the root; `union(a, b)` hangs one root under the other. With two small tricks, **union by size** and **path compression**, both operations take nearly constant time: O(α(n)) amortized, where α is a function that stays below 5 for any input a computer can hold. Use it when edges arrive one at a time and you need to know what's connected, to count components, or to spot the edge that closes a cycle.

## Why it matters

"Are these two connected?" can be answered with a [BFS or DFS](bfs-and-dfs-on-graphs-and-grids.md), but each search costs O(V + E). When edges keep arriving and the question is asked after each one, searching again every time is far too slow. Union-find absorbs each edge in almost O(1) and answers each question in almost O(1). It also needs no adjacency list: it works straight from the edge list. Problems that hint at it: "connected components", "is this a valid tree", "which edge makes the cycle", "group the accounts that share an email", and, later, building a minimum spanning tree with Kruskal's algorithm ([Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md)).

## How it works

### Groups as trees of parent pointers

Store one array, `parent`, with an entry per node. At the start, every node is its own group: `parent[i] = i`, and a node whose parent is itself is a **root**.

- **`find(x)`**: follow `parent` from x until you reach a root. That root is the group's name, so two nodes are in the same group exactly when `find` gives the same root for both.
- **`union(a, b)`**: find both roots. If they're equal, a and b were already connected, and union reports it. Otherwise set one root's parent to the other root: the two trees become one.

That's the whole structure. A tree here has nothing to do with the edges of the graph: it is just a record of which nodes are grouped together, and its shape only affects speed.

### Two tricks that keep the trees flat

Plain union-find can build a long chain: union 1 with 2, then 2's root with 3, and so on, and `find` on the bottom node walks the whole chain, O(n). Two tricks stop that:

1. **Union by size.** Keep the size of each group and always hang the **smaller** tree under the root of the larger one. A node only moves one level deeper when its group at least doubles, so no tree gets deeper than log₂ n. (Union by **rank**, an upper bound on the height, works the same way.)
2. **Path compression.** After `find(x)` has found the root, point every node on the path straight at the root. The next `find` on any of them takes one step.

![Before find(4), node 4 sits at the bottom of a chain 4 to 3 to 2 to the root 1; after find(4), nodes 2, 3 and 4 all point straight at the root](diagrams/union-find-path-compression.drawio.svg)

One `find` pays for walking the long path once, and every later `find` on those nodes is a single step: that's why the cost averages out to nearly constant.

| Version | Cost of one `find` or `union` |
|---|---|
| No tricks | O(n) in the worst case: a chain |
| Union by size (or rank) only | O(log n) |
| Path compression only | O(log n) amortized |
| Both | O(α(n)) amortized: effectively constant |

"Amortized" means averaged over a sequence of operations: a single `find` can still be slow, but it flattens the path so that the ones after it are fast.

### The code

```python
class UnionFind:
    def __init__(self, n: int):
        self.parent = list(range(n))       # every node starts as its own root
        self.size = [1] * n
        self.count = n                     # how many groups there are

    def find(self, x: int) -> int:
        root = x
        while self.parent[root] != root:   # walk up to the root
            root = self.parent[root]
        while x != root:                   # walk again, pointing each node at the root
            nxt = self.parent[x]
            self.parent[x] = root
            x = nxt
        return root

    def union(self, a: int, b: int) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                   # already connected: this edge closes a cycle
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra                # hang the smaller tree under the bigger one
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.count -= 1
        return True


uf = UnionFind(6)
for a, b in [[0, 1], [2, 3], [1, 2], [0, 3], [4, 5]]:
    print((a, b), uf.union(a, b), uf.parent, uf.count)
# (0, 1) True [0, 0, 2, 3, 4, 5] 5
# (2, 3) True [0, 0, 2, 2, 4, 5] 4
# (1, 2) True [0, 0, 0, 2, 4, 5] 3
# (0, 3) False [0, 0, 0, 0, 4, 5] 3
# (4, 5) True [0, 0, 0, 0, 4, 4] 2
```

```typescript
class UnionFind {
  parent: number[];
  size: number[];
  count: number;                            // how many groups there are

  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i); // every node starts as its own root
    this.size = new Array(n).fill(1);
    this.count = n;
  }

  find(x: number): number {
    let root = x;
    while (this.parent[root] !== root) root = this.parent[root];  // walk up to the root
    while (x !== root) {                    // walk again, pointing each node at the root
      const next = this.parent[x];
      this.parent[x] = root;
      x = next;
    }
    return root;
  }

  union(a: number, b: number): boolean {
    let ra = this.find(a), rb = this.find(b);
    if (ra === rb) return false;            // already connected: this edge closes a cycle
    if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra]; // smaller tree under the bigger one
    this.parent[rb] = ra;
    this.size[ra] += this.size[rb];
    this.count--;
    return true;
  }
}

const uf = new UnionFind(6);
for (const [a, b] of [[0, 1], [2, 3], [1, 2], [0, 3], [4, 5]]) {
  console.log([a, b], uf.union(a, b), uf.parent.join(","), uf.count);
}
// [ 0, 1 ] true 0,0,2,3,4,5 5
// [ 2, 3 ] true 0,0,2,2,4,5 4
// [ 1, 2 ] true 0,0,0,2,4,5 3
// [ 0, 3 ] false 0,0,0,0,4,5 3
// [ 4, 5 ] true 0,0,0,0,4,4 2
```

Step by step:

| Edge | Roots found | What happens | Groups |
|---|---|---|---|
| 0 – 1 | 0 and 1 | 1 goes under 0 | {0, 1}, {2}, {3}, {4}, {5} |
| 2 – 3 | 2 and 3 | 3 goes under 2 | {0, 1}, {2, 3}, {4}, {5} |
| 1 – 2 | 0 and 2, both of size 2 | 2 goes under 0, taking 3 with it | {0, 1, 2, 3}, {4}, {5} |
| 0 – 3 | 0 and 0 (3 → 2 → 0, and the path is compressed: 3 now points at 0) | Nothing to join: **0 – 3 closes a cycle** | unchanged |
| 4 – 5 | 4 and 5 | 5 goes under 4 | {0, 1, 2, 3}, {4, 5} |

A shorter `find` that many people write is **path halving**, one loop that makes each node skip to its grandparent: `while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]`. It flattens the path more slowly but has the same overall cost, and it's quick to type in an interview.

### What it answers

| Question | How |
|---|---|
| How many connected components? | Start with n groups; every `union` that returns true merges two, so the answer is `count` at the end |
| Which edge closes a cycle? | The first edge whose `union` returns false: its two ends were already connected through earlier edges |
| Is this edge list a tree on n nodes? | Exactly n − 1 edges, and no `union` returns false (no cycle; with n − 1 edges and no cycle, the graph is also connected) |
| Are a and b connected now, as edges keep arriving? | `find(a) == find(b)` after each new edge |
| Group items that share something (emails, synonyms) | One node per item, `union` items that share, then gather items by their root |

### Union-find or a search?

| | Union-find | BFS or DFS |
|---|---|---|
| Input | Edges, one at a time, in any order | The whole graph, as an adjacency list |
| "Connected?" after each new edge | O(α(n)) | O(V + E) per question |
| Count components | Yes | Yes |
| Find the path between two nodes, or its length | No: it only knows the group | Yes; BFS gives the shortest |
| Remove an edge | Not supported: groups only ever merge | Rebuild and search again |
| Directed graphs | No: it tracks undirected connection only | Yes |

For a one-time count of components on a graph you already have, both are O(V + E) in practice; pick the one you write fastest. Union-find wins when edges arrive over time, when you only have an edge list, or when the question is "which edge breaks it".

## In practice

- **Kruskal's minimum spanning tree** sorts edges by weight and adds each one whose `union` succeeds, skipping those that would close a cycle ([Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md)).
- **Merging duplicates:** accounts that share an email, records that share a phone number, words declared synonyms. Each shared value unions the items that carry it, and the roots name the merged groups.
- **Labelling regions in an image** and **percolation** (does a path of open cells cross the grid?) use union-find on grid cells, with cell `(r, c)` numbered `r * cols + c`.
- When the labels are strings or large numbers, map each one to a small index first, or keep `parent` in a dictionary and add a node the first time you see it.

## Pitfalls

- **Comparing parents instead of roots.** `parent[a] == parent[b]` can be false for two nodes in the same group, because they may sit at different depths. Always compare `find(a)` and `find(b)`.
- **Linking the nodes instead of their roots.** `parent[b] = a` without finding the roots first can cut b off from the rest of its old group, or create a loop. Link `find(b)`'s root under `find(a)`'s root.
- **Labels from 1 to n.** An array of size n has no slot for node n. Make it n + 1 long and ignore slot 0.
- **Using it on a directed graph.** Union-find ignores direction: for a directed graph, a → b and b → a look like one connection, and a → b → c with a → c looks like a cycle although it isn't one. Cycles in directed graphs need [topological sort](topological-sort.md) or a DFS with three states.
- **A recursive `find` without union by size.** Before compression, a chain can be n long, and a recursive `find` on it hits Python's recursion limit. Use the loop version, or union by size, which keeps the depth at log₂ n.

## Self-check

1. Why does union-find compare `find(a) == find(b)` and not `parent[a] == parent[b]`?
2. With no tricks, which order of unions on nodes 0 to n − 1 makes `find` take O(n)? Which trick prevents it, and how?
3. Edges arrive as 1 – 2, 2 – 3, 3 – 1, 3 – 4. Which `union` returns false, and what does that tell you?
4. A graph has 5 nodes and these edges: 0 – 1, 1 – 2, 3 – 4, 2 – 0. How many components, and is it a tree?
5. Can union-find tell you the length of the path between two connected nodes? Why or why not?
6. Why does every node's depth stay at most log₂ n with union by size?

<details>
<summary>Answers</summary>

1. Two nodes in the same group can have different parents: one might hang directly under the root, the other two levels down. Only the root is the same for everything in the group, and `find` is what returns it.
2. Adding the nodes one at a time, each time hanging the whole existing tree's root under the new node: 0 under 1, then 1 under 2, then 2 under 3, and so on. The parents form a chain 0 → 1 → 2 → … → n − 1, and `find(0)` walks all of it. Union by size does the opposite, hanging the single new node under the big tree's root, so the tree stays one level deep; path compression would also flatten the chain the first time it's walked.
3. `union(3, 1)` returns false: 1 and 3 were already connected through 2, so the edge 3 – 1 closes the cycle 1 – 2 – 3 – 1. The edge 3 – 4 then joins 4 to that group.
4. Two components: {0, 1, 2} and {3, 4}. It isn't a tree: 4 edges on 5 nodes is the right count, but `union(2, 0)` returns false (a cycle), and the graph is in two pieces.
5. No. Union-find only records which group a node is in. Its parent trees are reshaped by compression and unions and have nothing to do with the real edges, so their depth says nothing about path length. Use BFS for that.
6. A node only goes one level deeper when its root is hung under another, and union by size only does that when its group is the smaller one, so the merged group is at least twice the size of the node's old group. A group can't double more than log₂ n times before it holds all n nodes.

</details>

## Related

- [Graphs and how to store them](graphs-and-how-to-store-them.md): edge lists, components and what makes a graph a tree.
- [BFS and DFS on graphs and grids](bfs-and-dfs-on-graphs-and-grids.md): the other way to find components, and the one that also finds paths.
- [Topological sort](topological-sort.md): cycle detection for directed graphs, where union-find doesn't work.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): amortized cost, averaged over a sequence of operations.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): a dictionary of parents when the nodes aren't numbered 0 to n − 1.
- [Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md): Kruskal's algorithm, which uses union-find to skip edges that would close a cycle.

## References

- [Case Study: Union-Find, Algorithms, 4th edition (Sedgewick and Wayne)](https://algs4.cs.princeton.edu/15uf/): quick-find, quick-union, weighted quick-union and path compression, with proofs of the log n depth.
- [inverse Ackermann function (NIST DADS)](https://xlinux.nist.gov/dads/HTML/inverseAckermann.html): the α(n) in the cost, and how slowly it grows.
- [connected components (NIST DADS)](https://xlinux.nist.gov/dads/HTML/connectedComponents.html): the definition of a connected component.
- [NeetCode roadmap](https://neetcode.io/roadmap): the topic order and the problems for this topic.
