---
title: "Minimum spanning trees: Prim and Kruskal"
track: dsa
section: 13-advanced-graphs
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Minimum spanning trees: Prim and Kruskal

> **TL;DR:** A minimum spanning tree (MST) joins all V nodes of a connected, weighted, undirected graph with V − 1 edges, at the lowest possible total weight. **Prim** grows one tree from any node, always adding the cheapest edge that reaches a new node: O(E log V) with a min-heap, or O(V²) with plain arrays when every pair of nodes is joined. **Kruskal** sorts all edges and keeps each one that doesn't close a cycle, checked with union-find: O(E log E). Both are greedy, and both are right for the same reason: the cheapest edge across any split of the nodes is always safe to take.

## Why it matters

Laying cable between buildings, pipes between towns, or roads between villages: every place must be reachable, and each link has a cost. The cheapest network that connects everything is a minimum spanning tree. It also shows up in clustering (cut the heaviest MST edges to split points into groups) and as a step in approximation algorithms.

In interviews, the wording is "connect all", "every point reachable", "minimum total cost to join". Don't mix it up with shortest paths:

| Question | Minimises | Algorithm |
|---|---|---|
| Cheapest way from A to B | The total of one path | Dijkstra, Bellman-Ford |
| Cheapest network that joins everything | The total of all chosen edges | Prim, Kruskal |

The path between two nodes inside an MST is often not their shortest path. In a triangle with sides 2, 2 and 3, the MST keeps the two edges of 2, so its path between the ends of the 3-edge costs 4, more than the direct 3.

## How it works

### Spanning trees

A **spanning tree** of a connected graph keeps all V nodes and just enough edges to connect them with no cycle. That is always exactly V − 1 edges: start from V separate nodes, and each edge that doesn't close a cycle joins two groups into one, so it takes V − 1 edges to get down to a single group. One more edge would close a cycle; one fewer leaves two groups.

A graph has many spanning trees. The **minimum** one has the smallest total weight. When all weights are different, there is exactly one MST; with ties there can be several, all with the same total.

### The cut rule: why greedy works

Split the nodes into two groups, any way you like. Among the edges that cross from one group to the other, the cheapest one belongs to a minimum spanning tree.

The reason: take an MST that doesn't use that edge `e`. Adding `e` to it closes a cycle, and that cycle has to cross between the two groups a second time, through some other edge `f`. `f` costs at least as much as `e`, because `e` was the cheapest crossing edge. Swap `f` out for `e`: it's still a spanning tree, and its total didn't go up. So some MST contains `e`.

Prim and Kruskal are the same rule with different splits.

### Prim: grow one tree

1. Put any node in the tree.
2. Keep a min-heap of `(weight, node)` for the edges leaving the tree.
3. Pop the cheapest. If its node is already in the tree, skip it. Otherwise add the node, add the weight to the total, and push the edges from it to nodes not yet in the tree.
4. Stop when all V nodes are in the tree.

The split is "the tree so far" against "everything else", and the heap hands over the cheapest edge across it. Each edge is pushed at most once, when the first of its two ends joins, and each push or pop costs O(log E), so the total is O(E log E), the same as O(E log V).

Prim looks like [Dijkstra](shortest-paths-dijkstra-and-bellman-ford.md) with one difference: Dijkstra ranks a node by the whole path to it, `dist[u] + w`, while Prim ranks it by the single edge `w` that would join it.

**Dense graphs.** When every pair of nodes has an edge, as with points on a plane where any two can be joined, E is about V²/2, and building that many edges is slow and wastes memory. Keep instead `best[v]`, the cheapest edge from the tree to `v`. Each step picks the unvisited node with the smallest `best`, adds it, and lowers `best` for every other unvisited node through it. That's V steps of O(V) each: O(V²), with no edge list and no heap.

### Kruskal: cheapest edges first

1. Sort all edges by weight.
2. Go through them in order. For each edge `(u, v)`, if `u` and `v` are already connected, skip it: it would close a cycle. Otherwise keep it and join their groups.
3. Stop after V − 1 edges.

The split here is "the group that `u` is in" against everything else: no cheaper edge crossed it, or it would already have joined them. Sorting costs O(E log E), and the rest is nearly O(E).

Checking "already connected?" quickly needs **union-find** (a disjoint set). Each node points to a parent, and each group has one root that points to itself. `find(x)` follows parents up to the root; two nodes are in the same group when their roots match. `union(x, y)` points one root at the other. With **path compression** (each `find` points the nodes it passes closer to the root) and **union by size** (the smaller group goes under the bigger one), each operation is almost O(1).

### Both on one graph

![An undirected graph with five nodes A to E; the minimum spanning tree edges B–C 1, B–D 2, A–C 3 and D–E 5 are drawn thick, and the unused edges A–B 4, C–D 4 and C–E 6 are dashed](diagrams/mst-example.drawio.svg)

The four thick edges join all five nodes for 11; each dashed edge would close a cycle with thick edges that are no heavier.

**Kruskal** takes the edges in order of weight:

| Edge | Weight | Action | Groups after |
|---|---|---|---|
| B–C | 1 | Keep | {B, C}, {A}, {D}, {E} |
| B–D | 2 | Keep | {B, C, D}, {A}, {E} |
| A–C | 3 | Keep | {A, B, C, D}, {E} |
| A–B | 4 | Skip: A and B are in the same group | |
| C–D | 4 | Skip: same group | |
| D–E | 5 | Keep: that's 4 edges, stop | {A, B, C, D, E} |

**Prim**, starting from A, with the heap as `(weight, node)`:

| Pop | Action | Heap after |
|---|---|---|
| (start) | A joins | (3, C), (4, B) |
| (3, C) | C joins through A–C | (1, B), (4, B), (4, D), (6, E) |
| (1, B) | B joins through B–C | (2, D), (4, B), (4, D), (6, E) |
| (2, D) | D joins through B–D | (4, B), (4, D), (5, E), (6, E) |
| (4, B), (4, D) | Skip: already in the tree | (5, E), (6, E) |
| (5, E) | E joins through D–E: all 5 in, stop | (6, E) |

Both give the same tree, 3 + 1 + 2 + 5 = 11.

### Which one to use

| | Prim with a heap | Prim with arrays | Kruskal |
|---|---|---|---|
| Time | O(E log V) | O(V²) | O(E log E) |
| Best input | Adjacency list | Every pair joined: points, a distance matrix | A plain list of edges |
| Needs | A heap | Two arrays | Sorting and union-find |

If the graph isn't connected, there is no spanning tree. Kruskal then ends with fewer than V − 1 edges and Prim reaches fewer than V nodes; check the count before returning the total.

## In practice

The TypeScript versions use the `Heap` class from [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md). The examples use the graph in the diagram, with A = 0, B = 1, C = 2, D = 3 and E = 4, as an undirected list of edges `[u, v, w]`.

**Prim with a heap:**

```python
import heapq

def prim(n: int, edges: list[list[int]]) -> int:
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((w, v))
        graph[v].append((w, u))           # undirected: both directions
    in_tree = [False] * n
    heap = [(0, 0)]                       # (weight of the joining edge, node); node 0 joins for free
    total = joined = 0
    while heap and joined < n:
        w, u = heapq.heappop(heap)
        if in_tree[u]:
            continue                      # reached again by a dearer edge
        in_tree[u] = True
        total += w
        joined += 1
        for edge in graph[u]:
            if not in_tree[edge[1]]:
                heapq.heappush(heap, edge)
    return total if joined == n else -1   # -1: the graph isn't connected

edges = [[0, 2, 3], [1, 2, 1], [1, 3, 2], [3, 4, 5], [0, 1, 4], [2, 3, 4], [2, 4, 6]]
print(prim(5, edges))  # 11
```

```typescript
function prim(n: number, edges: number[][]): number {
  const graph: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    graph[u].push([w, v]);
    graph[v].push([w, u]);                     // undirected: both directions
  }
  const inTree = new Array<boolean>(n).fill(false);
  const heap = new Heap<[number, number]>((x, y) => x[0] < y[0]); // [weight, node]
  heap.push([0, 0]);
  let total = 0, joined = 0;
  while (heap.size > 0 && joined < n) {
    const [w, u] = heap.pop()!;
    if (inTree[u]) continue;                   // reached again by a dearer edge
    inTree[u] = true;
    total += w;
    joined++;
    for (const edge of graph[u]) if (!inTree[edge[1]]) heap.push(edge);
  }
  return joined === n ? total : -1;            // -1: the graph isn't connected
}

const edges = [[0, 2, 3], [1, 2, 1], [1, 3, 2], [3, 4, 5], [0, 1, 4], [2, 3, 4], [2, 4, 6]];
console.log(prim(5, edges)); // 11
```

**Kruskal with union-find:**

```python
def kruskal(n: int, edges: list[list[int]]) -> int:
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]  # path compression: skip a level
            x = parent[x]
        return x

    total = used = 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru == rv:
            continue                       # already connected: would close a cycle
        if size[ru] < size[rv]:
            ru, rv = rv, ru
        parent[rv] = ru                    # union by size: small group under big
        size[ru] += size[rv]
        total += w
        used += 1
        if used == n - 1:
            break
    return total if used == n - 1 else -1

print(kruskal(5, edges))  # 11
```

```typescript
function kruskal(n: number, edges: number[][]): number {
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array<number>(n).fill(1);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];           // path compression: skip a level
      x = parent[x];
    }
    return x;
  };
  let total = 0, used = 0;
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    let ru = find(u), rv = find(v);
    if (ru === rv) continue;                   // would close a cycle
    if (size[ru] < size[rv]) [ru, rv] = [rv, ru];
    parent[rv] = ru;                           // union by size
    size[ru] += size[rv];
    total += w;
    if (++used === n - 1) break;
  }
  return used === n - 1 ? total : -1;
}

console.log(kruskal(5, edges)); // 11
```

Sort with `(a, b) => a[2] - b[2]`: JavaScript's default `sort()` compares as strings and puts 10 before 9.

**Prim with arrays, for a complete graph.** Pass a function that gives the cost of joining two nodes, so no edge list is ever built:

```python
def prim_dense(n: int, cost) -> int:
    best = [float("inf")] * n             # cheapest edge from the tree to each node
    best[0] = 0
    in_tree = [False] * n
    total = 0
    for _ in range(n):
        u = min((v for v in range(n) if not in_tree[v]), key=lambda v: best[v])
        in_tree[u] = True
        total += best[u]
        for v in range(n):
            if not in_tree[v]:
                best[v] = min(best[v], cost(u, v))
    return total

matrix = [[0, 4, 3, 9, 9], [4, 0, 1, 2, 9], [3, 1, 0, 4, 6], [9, 2, 4, 0, 5], [9, 9, 6, 5, 0]]
print(prim_dense(5, lambda i, j: matrix[i][j]))  # 11
```

```typescript
function primDense(n: number, cost: (i: number, j: number) => number): number {
  const best = new Array<number>(n).fill(Infinity); // cheapest edge from the tree to each node
  best[0] = 0;
  const inTree = new Array<boolean>(n).fill(false);
  let total = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let v = 0; v < n; v++) if (!inTree[v] && (u === -1 || best[v] < best[u])) u = v;
    inTree[u] = true;
    total += best[u];
    for (let v = 0; v < n; v++) if (!inTree[v]) best[v] = Math.min(best[v], cost(u, v));
  }
  return total;
}

const matrix = [[0, 4, 3, 9, 9], [4, 0, 1, 2, 9], [3, 1, 0, 4, 6], [9, 2, 4, 0, 5], [9, 9, 6, 5, 0]];
console.log(primDense(5, (i, j) => matrix[i][j])); // 11
```

The matrix is the same graph, with 9 standing for the pairs that have no edge.

### Which problems use it

| Problem | What the algorithm does |
|---|---|
| Min Cost to Connect All Points | Every pair of points is an edge weighted by Manhattan distance; Prim with arrays runs in O(n²) without building the n²/2 edges. Kruskal works too, in O(n² log n) |

## Pitfalls

- **Adding up path lengths in Prim.** Pushing `dist[u] + w` instead of `w` turns Prim into Dijkstra and builds the shortest-path tree, which can cost more in total.
- **Not skipping nodes already in the tree.** In Prim with a heap, the same node is often pushed several times. Without the check, a later, dearer edge to it is counted too.
- **Building every edge of a complete graph.** 1000 points make about 500,000 edges. Kruskal on them still works, but Prim with arrays is simpler and needs no extra memory.
- **Union on nodes instead of roots.** `parent[u] = v` without `find` first can split a group or loop forever. Always link roots.
- **Assuming the graph is connected.** If it isn't, there's no spanning tree; count the edges or nodes before returning a total.
- **Directed graphs.** Prim and Kruskal are for undirected graphs. The directed version, a minimum arborescence, needs a different algorithm (Chu-Liu/Edmonds).

## Self-check

1. Why does every spanning tree of a graph with V nodes have exactly V − 1 edges?
2. In Kruskal, how do you know an edge would close a cycle, and why is it safe to skip it?
3. You must connect 1000 points where any two can be joined. Which algorithm and version do you choose, and what does it cost?
4. Every edge weight goes up by 5. Can the MST change?
5. What is the one line that differs between Prim with a heap and Dijkstra?

<details>
<summary>Answers</summary>

1. Each edge that doesn't close a cycle merges two groups of nodes into one. Starting from V groups, it takes V − 1 merges to reach one group. Any extra edge would join two nodes already in the same group, which closes a cycle.
2. Its two ends already have the same root in union-find, so a path between them exists among the kept edges, and adding the edge would make a cycle. All edges on that path are no heavier, because Kruskal took them earlier, so the new edge can't improve the tree.
3. Prim with arrays: O(V²) = about 10⁶ steps and O(V) memory, computing each distance when needed. Kruskal would first build and sort about 500,000 edges, O(V² log V).
4. No. Every spanning tree has exactly V − 1 edges, so every total rises by the same 5(V − 1), and the cheapest stays the cheapest. Both algorithms only compare edges, and the order of the edges is unchanged.
5. The priority pushed for a neighbour: Prim pushes the edge weight `w`, Dijkstra pushes the path cost `dist[u] + w`.

</details>

## Related

- [Shortest paths: Dijkstra and Bellman-Ford](shortest-paths-dijkstra-and-bellman-ford.md): the same heap loop, ranking nodes by the whole path instead of one edge.
- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): the min-heap behind Prim, and the TypeScript `Heap` class used above.
- [Sorting algorithms](../01-foundations/sorting-algorithms.md): the O(E log E) sort that Kruskal starts with.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): undirected weighted graphs, stored with each edge in both nodes' lists.
- [Union-find](../12-graphs/union-find.md): the structure behind Kruskal's cycle check.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): when a choice made once and never undone is safe.

## References

- [Minimum Spanning Trees (Sedgewick and Wayne, Algorithms, 4th edition)](https://algs4.cs.princeton.edu/43mst/): the cut property, lazy and eager Prim, and Kruskal, with Java code.
- [MIT 6.046 Lecture 12: Greedy Algorithms: Minimum Spanning Tree](https://ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/resources/lecture-12-greedy-algorithms-minimum-spanning-tree/): greedy algorithms, which take the best-looking choice at each step, and why that choice is safe for a minimum spanning tree.
- [Union-Find (Sedgewick and Wayne, Algorithms, 4th edition)](https://algs4.cs.princeton.edu/15uf/): disjoint sets, weighted quick-union (union by size) and path compression.
- [A note on two problems in connexion with graphs (E. W. Dijkstra, 1959)](https://ir.cwi.nl/pub/9256): the first of its two problems is the minimum spanning tree, solved by growing one tree as Prim does.
