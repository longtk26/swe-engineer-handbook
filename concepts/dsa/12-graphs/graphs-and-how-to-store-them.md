---
title: Graphs and how to store them
track: dsa
section: 12-graphs
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Graphs and how to store them

> **TL;DR:** A graph is a set of nodes joined by edges. An edge can go both ways (undirected) or one way (directed), and it can carry a weight. In code, a graph is almost always an **adjacency list**: for each node, the list of its neighbours, built in one pass over the edges, O(V + E) memory for V nodes and E edges. An **adjacency matrix** (a V × V table of yes/no) answers "are u and v joined?" in O(1) but costs O(V²) memory. Many problems never say "graph": a grid is a graph whose nodes are cells, and "words one letter apart" is a graph whose edges come from a rule.

## Why it matters

Graph problems hide behind everyday words: courses and prerequisites, cities and roads, islands on a map, accounts and friendships, words that differ by one letter. Once you name the nodes and the edges, a handful of algorithms ([BFS and DFS](bfs-and-dfs-on-graphs-and-grids.md), [topological sort](topological-sort.md), [union-find](union-find.md)) solve most of them. Before any of those can run, the input has to become a graph in the right shape, and that step is where many solutions go wrong: a missing reverse edge, a lost node with no edges, a prerequisite pointing the wrong way.

## How it works

### The words you need

| Term | Meaning | Example |
|---|---|---|
| Node (vertex) | One thing in the graph | A course, a city, a grid cell |
| Edge | A link between two nodes | "Course 0 before course 1", a road |
| Undirected | The edge works both ways | A road you can drive both ways, a friendship |
| Directed | The edge works one way, from u to v | "b must come before a", a web link |
| Weighted | Each edge has a number: a cost, a distance, a time | Road lengths in km |
| Neighbours | The nodes one edge away | Up, down, left and right of a grid cell |
| Degree | How many edges touch a node; a directed graph has an **in-degree** (edges coming in) and an **out-degree** (edges going out) | A course with 2 prerequisites has in-degree 2 |
| Path | A walk from node to node along edges | 0 → 1 → 3 |
| Cycle | A path that comes back to where it started | 0 → 1 → 2 → 0 |
| Connected component | A group of nodes that can all reach each other, with no edge leaving the group | One island |
| DAG | A directed acyclic graph: directed, with no cycle | Course prerequisites that can be satisfied |
| Tree | An undirected graph that is connected and has no cycle | A file system, the [trie](../09-tries/tries.md) of a word list |

V stands for the number of nodes and E for the number of edges; costs on graphs are written with both, such as O(V + E).

### Three ways to store a graph

Problems usually hand you an **edge list**: `edges = [[0, 1], [0, 2], [1, 2], [2, 3]]`. That is fine for reading the input, but to explore the graph you need "who are the neighbours of node u?" fast, so you convert it.

![The same undirected graph with 4 nodes and 4 edges, stored as an adjacency list (each node with its neighbours) and as an adjacency matrix (a 4 by 4 table with 1 where two nodes are joined)](diagrams/graph-representations.drawio.svg)

The list stores each edge twice, once from each end, and nothing else; the matrix stores every possible pair, joined or not, so it's symmetric across its diagonal and mostly zeros when the graph is sparse.

| | Edge list | Adjacency list | Adjacency matrix |
|---|---|---|---|
| Memory | O(E) | O(V + E) | O(V²) |
| List the neighbours of u | O(E): scan every edge | O(degree of u) | O(V): scan a row |
| Is there an edge u – v? | O(E) | O(degree of u), or O(1) with a set per node | O(1) |
| Visit the whole graph (BFS, DFS) | Too slow without converting | O(V + E) | O(V²) |
| Use when | Reading input; [union-find](union-find.md), which only needs the edges one by one | Almost always | Small dense graphs (V up to a few thousand), or many "is u joined to v?" questions |

Most interview graphs are **sparse**: E is close to V, far below V². With 10⁵ nodes, a matrix needs 10¹⁰ cells, which doesn't fit in memory, while the list needs a few hundred thousand entries.

### Building an adjacency list

One pass over the edges. For an undirected edge, add it in both directions; for a directed one, only from its start.

```python
def build_graph(n: int, edges: list[list[int]], directed: bool = False) -> list[list[int]]:
    graph = [[] for _ in range(n)]      # every node gets an entry, even with no edges
    for a, b in edges:
        graph[a].append(b)
        if not directed:
            graph[b].append(a)          # an undirected edge goes both ways
    return graph


edges = [[0, 1], [0, 2], [1, 2], [2, 3]]
print(build_graph(4, edges))                  # [[1, 2], [0, 2], [0, 1, 3], [2]]
print(build_graph(4, edges, directed=True))   # [[1, 2], [2], [3], []]
```

```typescript
function buildGraph(n: number, edges: number[][], directed = false): number[][] {
  const graph: number[][] = Array.from({ length: n }, () => []); // one entry per node
  for (const [a, b] of edges) {
    graph[a].push(b);
    if (!directed) graph[b].push(a);    // an undirected edge goes both ways
  }
  return graph;
}

const edges = [[0, 1], [0, 2], [1, 2], [2, 3]];
console.log(buildGraph(4, edges));        // [[1, 2], [0, 2], [0, 1, 3], [2]]
console.log(buildGraph(4, edges, true));  // [[1, 2], [2], [3], []]
```

`Array.from({ length: n }, () => [])` makes n separate arrays. `new Array(n).fill([])` would put the **same** array in every slot, so every node would share one neighbour list.

When the nodes aren't the numbers 0 to n − 1 (names, words, labels from 1 to n), use a map from node to list: `defaultdict(list)` in Python, a `Map<string, string[]>` in TypeScript. A weighted graph stores pairs: `graph[a].append((b, weight))`.

Some problems already give you nodes as objects with a list of neighbours, like a `Node` with `val` and `neighbors`. That is an adjacency list too, spread across the objects.

### Grids are graphs

A grid of `rows × cols` cells is a graph where each cell `(r, c)` is a node and its neighbours are the cells directly up, down, left and right, as long as they're inside the grid and allowed (land, not a wall). You never build this graph; you compute the neighbours on the fly:

```python
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))     # down, up, right, left

def neighbours(grid: list[list[str]], r: int, c: int):
    rows, cols = len(grid), len(grid[0])
    for dr, dc in DIRECTIONS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < rows and 0 <= nc < cols:       # inside the grid
            yield nr, nc


grid = [list("ab"), list("cd")]
print(list(neighbours(grid, 0, 0)))   # [(1, 0), (0, 1)]: a corner has only 2
```

```typescript
const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // down, up, right, left

function neighbours(grid: string[][], r: number, c: number): [number, number][] {
  const rows = grid.length, cols = grid[0].length;
  const out: [number, number][] = [];
  for (const [dr, dc] of DIRECTIONS) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]); // inside the grid
  }
  return out;
}

const grid = [["a", "b"], ["c", "d"]];
console.log(neighbours(grid, 0, 0)); // [[1, 0], [0, 1]]: a corner has only 2
```

A grid has V = rows · cols nodes and fewer than 2V edges (each cell joins at most its right and down neighbour, counting each edge once), so a full walk is O(rows · cols). When diagonal moves count too, add the four diagonal directions. To store a cell in a set or a single array, either use the pair `(r, c)` (Python tuples are hashable) or turn it into one number, `r * cols + c`, which also works as a `Set` key in TypeScript, where two arrays `[r, c]` are never equal as keys.

### Graphs built from a rule

Some graphs have no edge list at all: the edges come from a rule. In a word ladder, two words are joined when they differ in exactly one letter. In a lock puzzle, two combinations are joined when one wheel turns by one step. The nodes are the possible states, and you generate a node's neighbours when you reach it.

How you generate them matters. For n words of length L, comparing every pair of words costs O(n² · L), which for 5,000 words of 10 letters is 250 million letter checks. Generating candidates is cheaper: change each position to each of the 26 letters and look the result up in a set, O(26 · L) lookups per word. Another option groups words by **pattern**: `hot` belongs to `*ot`, `h*t` and `ho*`, and two words are neighbours exactly when they share a pattern.

```python
from collections import defaultdict

words = ["hot", "dot", "dog", "lot", "log", "cog"]
by_pattern = defaultdict(list)
for w in words:
    for i in range(len(w)):
        by_pattern[w[:i] + "*" + w[i + 1:]].append(w)   # "hot" -> "*ot", "h*t", "ho*"

print(by_pattern["*ot"])   # ['hot', 'dot', 'lot']: all one letter apart
print(by_pattern["do*"])   # ['dot', 'dog']
```

```typescript
const words = ["hot", "dot", "dog", "lot", "log", "cog"];
const byPattern = new Map<string, string[]>();
for (const w of words) {
  for (let i = 0; i < w.length; i++) {
    const key = w.slice(0, i) + "*" + w.slice(i + 1);     // "hot" -> "*ot", "h*t", "ho*"
    if (!byPattern.has(key)) byPattern.set(key, []);
    byPattern.get(key)!.push(w);
  }
}
console.log(byPattern.get("*ot")); // ["hot", "dot", "lot"]: all one letter apart
console.log(byPattern.get("do*")); // ["dot", "dog"]
```

### Trees, and how to tell one from a graph

A tree on n nodes is a connected graph with no cycle, and it always has exactly **n − 1 edges**. Any two of these three facts imply the third:

1. It's connected.
2. It has no cycle.
3. It has n − 1 edges.

So to check that an edge list forms a tree, count the edges first: anything other than n − 1 is an instant no. With exactly n − 1 edges, one more check is enough: either "connected" (one BFS or DFS reaches all n nodes) or "no cycle" (union-find never meets an edge whose two ends are already connected). A [binary tree](../08-trees/binary-trees-and-traversals.md) or a [trie](../09-tries/tries.md) is a tree with one node picked as the root and every edge pointing down from a parent to a child.

## In practice

- **Read the input format first.** Are the labels 0 to n − 1 or 1 to n? Is n given, so that nodes with no edges still count? Can an edge repeat, or join a node to itself? Is `[a, b]` "a before b" or "b before a"? Each answer changes how you build the graph.
- **Pick the direction from the question.** In "b must be done before a", an edge b → a lets you follow the order forwards; the reverse edge a → b lets you list what a needs. Either works if you're consistent.
- **Graphs are everywhere in real systems.** Package managers and build tools keep a DAG of dependencies and install or build them in [topological order](topological-sort.md). A web crawler walks the graph of links between pages ([Web crawler](../../system-design/03-case-studies/web-crawler.md)). Maps are weighted graphs of roads, and shortest-path searches run on them ([Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md)).

## Pitfalls

- **Forgetting the reverse edge.** For an undirected graph, `graph[a].append(b)` alone makes it directed: a BFS from b never sees a. Add both directions.
- **Losing nodes that have no edges.** Building the graph only from the edges (a `defaultdict` that gets keys when an edge mentions them) leaves out isolated nodes, and a count of components comes out too small. When n is given, create all n entries up front.
- **Sharing one list between all nodes.** `[[]] * n` in Python and `new Array(n).fill([])` in TypeScript fill every slot with the same list. Use `[[] for _ in range(n)]` and `Array.from({ length: n }, () => [])`.
- **A matrix for a big sparse graph.** V = 10⁵ makes a V × V matrix of 10¹⁰ cells. Use a list unless V is small.
- **Comparing all pairs to find a rule's edges.** For word-style graphs, generate each word's candidate neighbours instead: O(n · 26 · L) lookups beats O(n² · L) comparisons once n is in the thousands.

## Self-check

1. A graph has 100,000 nodes and 200,000 edges. Would you store it as an adjacency list or a matrix? Give the memory of each.
2. A 300 × 300 grid: how many nodes does it have, and about how many edges?
3. A graph has n nodes and n − 1 edges. Is it a tree? What else would you check?
4. In `prerequisites = [[a, b]]`, b must come before a. Draw the edge so that a node's in-degree counts its unmet prerequisites. Which way does it point?
5. Why does `[[]] * 3` break an adjacency list in Python?

<details>
<summary>Answers</summary>

1. An adjacency list: 100,000 entries plus 400,000 neighbour slots (each undirected edge stored twice), a few megabytes. A matrix needs 100,000² = 10¹⁰ cells, about 10 GB even at one byte each.
2. 90,000 nodes, one per cell. Each cell joins its right and lower neighbour, so the edges are about 2 · 90,000 = 180,000 (exactly 2 · 300 · 299 = 179,400).
3. Not necessarily: it could have a cycle in one part and a node cut off in another, for example a triangle plus a separate node (4 nodes, 3 edges). With n − 1 edges, also check that it's connected (one search reaches every node) or that it has no cycle; either one is enough.
4. b → a. Each edge into a is one prerequisite of a, so a's in-degree is how many courses a still waits for, and a is ready when it drops to 0.
5. It makes a list holding the same inner list three times. Appending a neighbour to node 0 adds it to every node's list. Build the list with `[[] for _ in range(3)]`.

</details>

## Related

- [BFS and DFS on graphs and grids](bfs-and-dfs-on-graphs-and-grids.md): the two ways to walk the graph once it's built.
- [Topological sort](topological-sort.md): ordering the nodes of a directed graph, and finding its cycles.
- [Union-find](union-find.md): connectivity straight from the edge list, without building the graph.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the map from node to neighbours, and the visited set.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): costs in two variables, such as O(V + E).
- [Linked lists](../07-linked-list/linked-lists.md): a list is a graph where every node has at most one outgoing edge.
- [Tries](../09-tries/tries.md): a tree of characters, and a DFS over a grid of letters.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): a tree with a root, where each node has at most two children.
- [Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md): weighted graphs, stored as lists of (neighbour, weight) pairs.
- [Web crawler](../../system-design/03-case-studies/web-crawler.md): the web as a graph of links, walked breadth first.
- [Minimum spanning trees: Prim and Kruskal](../13-advanced-graphs/minimum-spanning-trees-prim-and-kruskal.md): joining every node of a weighted undirected graph at the lowest total cost.
- [Eulerian paths](../13-advanced-graphs/eulerian-paths.md): using every edge exactly once, decided by in- and out-degrees.
- [Matrix techniques](../18-math-and-geometry/matrix-techniques.md): rotating, spiral-walking and marking a grid in place.

## References

- [Undirected Graphs, Algorithms, 4th edition (Sedgewick and Wayne)](https://algs4.cs.princeton.edu/41graph/): terms, the adjacency-list representation, and DFS and BFS on it.
- [Directed Graphs, Algorithms, 4th edition (Sedgewick and Wayne)](https://algs4.cs.princeton.edu/42digraph/): directed graphs, DAGs and their representation.
- [graph (NIST Dictionary of Algorithms and Data Structures)](https://xlinux.nist.gov/dads/HTML/graph.html): the definition and the main kinds of graph.
- [adjacency-list representation (NIST DADS)](https://xlinux.nist.gov/dads/HTML/adjacencyListRep.html) and [adjacency-matrix representation (NIST DADS)](https://xlinux.nist.gov/dads/HTML/adjacencyMatrixRep.html): the two storage formats and their costs.
- [collections.defaultdict (Python docs)](https://docs.python.org/3/library/collections.html#collections.defaultdict): the map that creates an empty neighbour list on first use.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): the TypeScript map for graphs whose nodes aren't numbers.
- [NeetCode roadmap](https://neetcode.io/roadmap): the topic order and the problems for this topic.
