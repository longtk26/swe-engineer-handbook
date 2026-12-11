---
title: BFS and DFS on graphs and grids
track: dsa
section: 12-graphs
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# BFS and DFS on graphs and grids

> **TL;DR:** Both searches visit every node reachable from a start, each once, in O(V + E) time, and both need a **visited set** so they don't loop forever on a cycle. **DFS** (depth-first search) follows one path as deep as it goes, then backs up; it's a recursive function or a loop with a stack, and it's the default for "visit or count every connected piece" (flood fill). **BFS** (breadth-first search) uses a queue and visits nodes in rings of distance 1, 2, 3…, so the first time it reaches a node is along a **shortest path** when every edge costs the same. Starting BFS from many sources at once (**multi-source BFS**) gives each node its distance to the nearest source in one pass.

## Why it matters

Most graph problems in interviews are one of these two searches with a twist: count the islands, find the fewest moves, spread rot through a crate, decide which cells can drain to the sea. Knowing the plain search by heart, and which one fits, turns those problems into filling in the twist. The choice matters: DFS gives no shortest paths, and a BFS that marks nodes at the wrong moment can blow up in time and memory.

## How it works

### One idea: a frontier and a visited set

Both searches keep a **frontier** of nodes found but not yet explored, and a **visited** set of nodes already found. Take a node from the frontier, look at its neighbours, add each new one to visited and to the frontier. The only difference is which node comes out next:

| | DFS | BFS |
|---|---|---|
| Frontier | A stack (or the call stack, with recursion) | A queue |
| Takes next | The newest node: goes deeper | The oldest node: finishes the current distance first |
| Finds shortest paths (equal edge costs) | No | Yes |
| Extra memory | O(depth of the path), up to O(V) | O(widest ring), up to O(V) |
| Typical uses | Flood fill, counting components, cycle detection, [topological sort](topological-sort.md), [backtracking](../11-backtracking/backtracking.md) | Fewest steps, distance to the nearest X, levels, spreading over time |

On the same graph, the two orders look like this:

![The same 7-node graph searched from A twice: BFS numbers the nodes A, B, C first, then D, E, F, then G, ring by ring; DFS goes A, B, D, G down one branch, backs up to E and F, and reaches C last](diagrams/bfs-vs-dfs-order.drawio.svg)

BFS finishes everything one edge away from A before anything two edges away. DFS reaches F through E, the long way round, and only gets to C, a direct neighbour of A, at the very end.

### DFS: go deep, then back up

The recursive form is the shortest to write. Mark a node as visited **before** exploring from it, so that no other path enters it again:

```python
graph = {
    "A": ["B", "C"], "B": ["A", "D", "E"], "C": ["A", "F"], "D": ["B", "G"],
    "E": ["B", "F"], "F": ["C", "E"], "G": ["D"],
}

def dfs_order(graph: dict[str, list[str]], start: str) -> list[str]:
    seen = {start}
    order = []

    def visit(u: str) -> None:
        order.append(u)
        for v in graph[u]:
            if v not in seen:
                seen.add(v)          # mark before going in: no node is entered twice
                visit(v)

    visit(start)
    return order


print(dfs_order(graph, "A"))   # ['A', 'B', 'D', 'G', 'E', 'F', 'C']
```

```typescript
const graph: Record<string, string[]> = {
  A: ["B", "C"], B: ["A", "D", "E"], C: ["A", "F"], D: ["B", "G"],
  E: ["B", "F"], F: ["C", "E"], G: ["D"],
};

function dfsOrder(graph: Record<string, string[]>, start: string): string[] {
  const seen = new Set([start]);
  const order: string[] = [];
  const visit = (u: string): void => {
    order.push(u);
    for (const v of graph[u]) {
      if (!seen.has(v)) {
        seen.add(v);               // mark before going in: no node is entered twice
        visit(v);
      }
    }
  };
  visit(start);
  return order;
}

console.log(dfsOrder(graph, "A")); // ["A", "B", "D", "G", "E", "F", "C"]
```

Recursion goes one call deeper per step along the path, and a path can be as long as the graph: a 300 × 300 grid of land is a path of up to 90,000 cells. Python stops at about 1,000 nested calls (`RecursionError`), and Node.js at roughly ten thousand ([Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md)). For big inputs, use your own stack:

```python
def dfs_order_iterative(graph: dict[str, list[str]], start: str) -> list[str]:
    seen, stack, order = set(), [start], []
    while stack:
        u = stack.pop()
        if u in seen:
            continue                 # pushed twice, by two neighbours: skip the copy
        seen.add(u)
        order.append(u)
        for v in reversed(graph[u]): # reversed, so neighbours come out in list order
            if v not in seen:
                stack.append(v)
    return order


print(dfs_order_iterative(graph, "A"))   # ['A', 'B', 'D', 'G', 'E', 'F', 'C']
```

```typescript
function dfsOrderIterative(graph: Record<string, string[]>, start: string): string[] {
  const seen = new Set<string>();
  const stack = [start];
  const order: string[] = [];
  while (stack.length > 0) {
    const u = stack.pop()!;
    if (seen.has(u)) continue;        // pushed twice, by two neighbours: skip the copy
    seen.add(u);
    order.push(u);
    for (const v of [...graph[u]].reverse()) {   // so neighbours come out in list order
      if (!seen.has(v)) stack.push(v);
    }
  }
  return order;
}

console.log(dfsOrderIterative(graph, "A")); // ["A", "B", "D", "G", "E", "F", "C"]
```

Here a node is marked when it comes **off** the stack, because that is when a true depth-first order visits it; the price is that a node can sit on the stack more than once, so the stack can hold up to E entries. When only "which nodes are reachable" matters, not the order, mark when pushing instead, as BFS does.

### BFS: one ring at a time

A queue hands nodes out in the order they were found. The start is at distance 0; its neighbours are found next, at distance 1; their new neighbours at distance 2; and so on. Because every node at distance d leaves the queue before any node at distance d + 1, the **first** time BFS finds a node is along a shortest path. So BFS marks a node and records its distance the moment it's found, never later.

```python
from collections import deque

def distances(graph: dict[str, list[str]], start: str) -> dict[str, int]:
    """Fewest edges from start to every node it can reach."""
    dist = {start: 0}                 # doubles as the visited set
    queue = deque([start])
    while queue:
        u = queue.popleft()           # O(1); list.pop(0) would be O(n)
        for v in graph[u]:
            if v not in dist:         # first time found = shortest
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist


print(distances(graph, "A"))
# {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 2, 'F': 2, 'G': 3}
```

```typescript
function distances(graph: Record<string, string[]>, start: string): Map<string, number> {
  const dist = new Map([[start, 0]]);   // doubles as the visited set
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {   // a head index: shift() is O(n)
    const u = queue[head];
    for (const v of graph[u]) {
      if (!dist.has(v)) {               // first time found = shortest
        dist.set(v, dist.get(u)! + 1);
        queue.push(v);
      }
    }
  }
  return dist;
}

console.log(distances(graph, "A"));
// Map(7) { 'A' => 0, 'B' => 1, 'C' => 1, 'D' => 2, 'E' => 2, 'F' => 2, 'G' => 3 }
```

To stop early at a target, return `dist[u]` when the target comes out of the queue (or when it's first found). When a problem counts **rounds** rather than distances, such as minutes of spreading, process the queue one layer at a time: note `len(queue)`, pop exactly that many, then add 1 to the round counter.

This only works when every edge costs the same. With weights (road lengths, prices), the path with the fewest edges isn't always the cheapest, and you need Dijkstra's algorithm ([Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md)).

### Flood fill: searching a grid

A grid is a graph whose nodes are cells and whose edges join side neighbours ([Graphs and how to store them](graphs-and-how-to-store-them.md)). **Flood fill** starts at a cell and spreads to every connected cell of the same kind, like a paint bucket in an image editor. Running it from every cell not yet visited counts the connected regions and measures them: one fill per island.

```python
def island_sizes(grid: list[str]) -> list[int]:
    """The size of each island of 'L' cells, in the order they're found."""
    rows, cols = len(grid), len(grid[0])
    seen = set()

    def fill(r: int, c: int) -> int:
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "L" or (r, c) in seen:
            return 0                  # off the map, water, or already counted
        seen.add((r, c))
        return 1 + fill(r + 1, c) + fill(r - 1, c) + fill(r, c + 1) + fill(r, c - 1)

    sizes = []
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "L" and (r, c) not in seen:
                sizes.append(fill(r, c))   # a new island starts here
    return sizes


world = ["LL..L",
         "L..LL",
         "..L..",
         "L...L"]
print(island_sizes(world))   # [3, 3, 1, 1, 1]
```

```typescript
function islandSizes(grid: string[]): number[] {
  const rows = grid.length, cols = grid[0].length;
  const seen = new Set<number>();          // cell (r, c) stored as r * cols + c
  const fill = (r: number, c: number): number => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return 0;  // off the map
    if (grid[r][c] !== "L" || seen.has(r * cols + c)) return 0;
    seen.add(r * cols + c);
    return 1 + fill(r + 1, c) + fill(r - 1, c) + fill(r, c + 1) + fill(r, c - 1);
  };
  const sizes: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === "L" && !seen.has(r * cols + c)) sizes.push(fill(r, c)); // a new island
    }
  }
  return sizes;
}

console.log(islandSizes(["LL..L", "L..LL", "..L..", "L...L"])); // [3, 3, 1, 1, 1]
```

The count of islands is `len(sizes)`, the largest is `max(sizes)`. When you may change the grid, overwrite each visited land cell with water instead of keeping a `seen` set: same result, less memory, and the grid itself remembers what's done. The corners touch diagonally, which doesn't count here: the bottom-left cell is its own island.

### Multi-source BFS: many starts at once

"How far is each room from the nearest gate?" could run one BFS per gate and keep the minimum, at a cost of one full search per gate. Instead, put **every** gate in the queue at distance 0 before the search starts. BFS then grows rings around all of them together, and each cell is reached first by the ring of the nearest gate.

![A 5 by 6 grid with two gates, walls in gray, and every room labelled with its distance to the nearer gate, the colour deepening with each ring](diagrams/multi-source-bfs-grid.drawio.svg)

The two sets of rings meet in the middle of the map, and the room next to the wall at the top is 5 steps away because it must go round the walls: one BFS finds all of this at once, in O(rows · cols).

```python
from collections import deque

def nearest_gate(plan: list[str]) -> list[list[int]]:
    """Steps from each cell to the nearest 'G'; walls '#' and unreachable rooms are -1."""
    rows, cols = len(plan), len(plan[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if plan[r][c] == "G":
                dist[r][c] = 0
                queue.append((r, c))          # every source starts at distance 0
    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and plan[nr][nc] != "#" and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    return dist


plan = ["...#..",
        ".#.#.G",
        "G#....",
        ".###.#",
        "......"]
for row in nearest_gate(plan):
    print(row)
# [2, 3, 4, -1, 2, 1]
# [1, -1, 5, -1, 1, 0]
# [0, -1, 4, 3, 2, 1]
# [1, -1, -1, -1, 3, -1]
# [2, 3, 4, 5, 4, 5]
```

```typescript
function nearestGate(plan: string[]): number[][] {
  const rows = plan.length, cols = plan[0].length;
  const dist = plan.map((row) => Array.from(row, () => -1));
  const queue: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (plan[r][c] === "G") {
        dist[r][c] = 0;
        queue.push([r, c]);                    // every source starts at distance 0
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && plan[nr][nc] !== "#" && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.push([nr, nc]);
      }
    }
  }
  return dist;
}

for (const row of nearestGate(["...#..", ".#.#.G", "G#....", ".###.#", "......"])) console.log(row.join(" "));
// 2 3 4 -1 2 1
// 1 -1 5 -1 1 0
// 0 -1 4 3 2 1
// 1 -1 -1 -1 3 -1
// 2 3 4 5 4 5
```

The same shape answers "how many minutes until the rot reaches every orange": the rotten ones are the sources, each layer is one minute, and a fresh orange that is never reached means the answer is "never".

### Search from the other side

Some questions ask, for every cell, "can it reach the edge?" or "can water from here reach the ocean?". Searching from every cell repeats work: O((rows · cols)²). Turn the question around and search **from the target**, once: start at the border cells and walk inwards along the reverse of the allowed moves. Every cell the search reaches can reach the border.

- **Water flowing downhill to an ocean:** water moves to a neighbour that is lower or equal, so search uphill from the ocean's border cells, stepping to neighbours that are **higher or equal**. Do it once per ocean; the cells found by both searches drain to both.
- **Regions enclosed by walls:** a region is safe if it touches the border. Flood-fill from every open cell on the border and mark what you reach; every open cell left unmarked is enclosed.

```python
def enclosed_land(grid: list[str]) -> int:
    """How many 'L' cells can't walk off the map, moving only between side-touching 'L' cells."""
    rows, cols = len(grid), len(grid[0])
    reached = set()
    stack = [(r, c) for r in range(rows) for c in range(cols)
             if (r in (0, rows - 1) or c in (0, cols - 1)) and grid[r][c] == "L"]
    reached.update(stack)                     # the border land is the start
    while stack:
        r, c = stack.pop()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "L" and (nr, nc) not in reached:
                reached.add((nr, nc))
                stack.append((nr, nc))
    total = sum(row.count("L") for row in grid)
    return total - len(reached)


print(enclosed_land(["....", ".LL.", "..L.", ".L.L"]))   # 3: the L at the bottom right is on the edge
```

```typescript
function enclosedLand(grid: string[]): number {
  const rows = grid.length, cols = grid[0].length;
  const reached = new Set<number>();
  const stack: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const onBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
      if (onBorder && grid[r][c] === "L") {
        reached.add(r * cols + c);              // the border land is the start
        stack.push([r, c]);
      }
    }
  }
  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    for (const [nr, nc] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === "L" && !reached.has(nr * cols + nc)) {
        reached.add(nr * cols + nc);
        stack.push([nr, nc]);
      }
    }
  }
  let total = 0;
  for (const row of grid) for (const ch of row) if (ch === "L") total++;
  return total - reached.size;
}

console.log(enclosedLand(["....", ".LL.", "..L.", ".L.L"])); // 3: the L at the bottom right is on the edge
```

The L in the bottom row, second column, is on the edge too, so it counts as reached; the three L cells in the middle never touch the border and are enclosed.

### Copying a graph

To copy a graph whose nodes are objects with neighbour lists, walk it with DFS or BFS and keep a hash map from each **original** node to its **copy**. The map does two jobs: it's the visited set (a node already in the map has been copied), and it's how a copy finds the copies of its neighbours. On a cycle, the copy of A is put in the map before A's neighbours are handled, so when the walk comes back round to A, it finds the copy instead of making a second one.

```python
class Node:
    def __init__(self, val: int, neighbors: "list[Node] | None" = None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


def copy_graph(start: Node) -> Node:
    copies: dict[Node, Node] = {}           # original -> copy; also the visited set

    def copy(node: Node) -> Node:
        if node in copies:
            return copies[node]             # already copied: reuse it, don't loop
        clone = Node(node.val)
        copies[node] = clone                # register before the neighbours
        clone.neighbors = [copy(nb) for nb in node.neighbors]
        return clone

    return copy(start)


a, b, c = Node(1), Node(2), Node(3)
a.neighbors, b.neighbors, c.neighbors = [b, c], [a, c], [a, b]   # a triangle
a2 = copy_graph(a)
print(a2 is a, [n.val for n in a2.neighbors], a2.neighbors[0].neighbors[0] is a2)
# False [2, 3] True
```

```typescript
class GraphNode {
  val: number;
  neighbors: GraphNode[];
  constructor(val: number, neighbors: GraphNode[] = []) {
    this.val = val;
    this.neighbors = neighbors;
  }
}

function copyGraph(start: GraphNode): GraphNode {
  const copies = new Map<GraphNode, GraphNode>();   // original -> copy; also the visited set
  const copy = (node: GraphNode): GraphNode => {
    const done = copies.get(node);
    if (done !== undefined) return done;            // already copied: reuse it, don't loop
    const clone = new GraphNode(node.val);
    copies.set(node, clone);                        // register before the neighbours
    clone.neighbors = node.neighbors.map(copy);
    return clone;
  };
  return copy(start);
}

const a = new GraphNode(1), b = new GraphNode(2), c = new GraphNode(3);
a.neighbors = [b, c]; b.neighbors = [a, c]; c.neighbors = [a, b];  // a triangle
const a2 = copyGraph(a);
console.log(a2 === a, a2.neighbors.map((n) => n.val), a2.neighbors[0].neighbors[0] === a2);
// false [ 2, 3 ] true
```

The same idea copies a list with random pointers ([Linked lists](../07-linked-list/linked-lists.md)).

### What it costs

| | Time | Extra space |
|---|---|---|
| Adjacency list, V nodes and E edges | O(V + E): each node is taken once, each edge looked at once from each end | O(V): visited set, plus the queue or stack |
| Grid of R × C cells | O(R · C): each cell has at most 4 neighbours | O(R · C) |
| Implicit graph (word ladder, n words of length L) | O(n · L · 26) lookups to generate neighbours, plus the cost of building each candidate string | O(n · L) |

## In practice

| Problem shape | Search |
|---|---|
| Count islands, measure them, count connected components | DFS (or BFS) from every unvisited cell or node |
| Copy a graph | DFS or BFS with a map from original to copy |
| Which cells can reach the border, or both oceans | DFS from the border, moving in reverse |
| Fewest steps from one start | BFS, stop at the target |
| Distance to the nearest of many sources, minutes until everything is reached | Multi-source BFS, one layer per minute |
| Fewest one-letter changes between two words | BFS on an implicit graph; build neighbours by changing letters or by wildcard patterns |

A web crawler walks the web's link graph breadth first, so that pages close to the starting points come before deep ones ([Web crawler](../../system-design/03-case-studies/web-crawler.md)). Garbage collectors find the objects a program can still reach with the same kind of search from its roots, and everything never reached is freed.

For a shortest path between two known ends, **bidirectional BFS** searches from both ends and stops when the two frontiers meet. Each side only goes about half the distance, so far fewer nodes are visited when every node has many neighbours.

## Pitfalls

- **Marking BFS nodes when they leave the queue.** A node can then be added several times, once by each neighbour that finds it first, and on a grid the queue can grow far past the number of cells. Mark it, and set its distance, at the moment you add it.
- **No visited set on an undirected graph.** Every edge leads back to where you came from, so the search runs forever. Even in a tree given as an undirected edge list, remember the parent or keep a set.
- **Using DFS for "fewest steps".** DFS finds *a* path, often a long one (it reached F through E above). Use BFS when every step costs the same.
- **Deep recursion on big grids.** A recursive flood fill over a 300 × 300 grid of land can nest 90,000 calls: far past Python's limit of about 1,000 and possibly past Node's stack. Use an explicit stack or BFS when a region can be large, or raise the limit with `sys.setrecursionlimit` and accept the risk of a crash.
- **`list.pop(0)` and `array.shift()` as a queue.** Both move every remaining item, which turns BFS into O(V²). Use `collections.deque` in Python and a head index in TypeScript.
- **Off by one when counting rounds.** In "minutes until everything rots", the starting sources are minute 0, and the round in which nothing new is reached doesn't count. Count a round only when it reaches something, or stop as soon as nothing fresh is left.

## Self-check

1. In the BFS vs DFS diagram, why does DFS reach F before C, although C is a direct neighbour of A?
2. Why must BFS mark a node as visited when it's added to the queue, not when it's taken out? What goes wrong otherwise?
3. A grid has 5 rotten oranges and 1,000 fresh ones. Why is one BFS from all 5 at once better than one BFS from each?
4. You want every cell from which water can reach the top-left border. Why search from the border instead of from each cell, and which way do the height checks go?
5. A recursive flood fill crashes with `RecursionError` on a 200 × 200 grid that is all land. Give two fixes.
6. Graph with nodes 0–4 and edges 0–1, 0–2, 1–3, 2–3, 3–4. What does BFS from 0 give as the distance to 4?

<details>
<summary>Answers</summary>

1. DFS goes as deep as it can before trying A's other neighbour: A → B → D → G, back to B, then E → F. F is new when E looks at it, so DFS enters it there; only after that whole branch is done does it return to A and try C.
2. A node in the queue isn't visited yet, so if it isn't marked, every other neighbour that sees it adds it again. The same node is then processed many times, and the queue can hold many copies of it: more work and more memory, though the distances stay right. Marking on adding keeps each node in the queue at most once.
3. One BFS per source costs one full pass each, 5 passes, and then needs a minimum per cell. With all 5 in the queue at time 0, one pass reaches each orange first from its nearest rotten one, so its time is right on the first visit: O(cells) in total.
4. Searching from each cell repeats almost the same search for every cell, O(cells²). From the border, one search marks every cell that can drain there, O(cells). The search walks water's path backwards, so it moves from a cell to a neighbour whose height is **greater than or equal** to it.
5. Write the fill with an explicit stack (or as BFS with a queue), so the depth of the walk no longer uses the call stack; or raise Python's limit with `sys.setrecursionlimit`, which can still crash the interpreter if the real stack runs out.
6. 3: 0 → 1 → 3 → 4 (or 0 → 2 → 3 → 4). Both 1 and 2 are at distance 1, 3 at 2, and 4 at 3.

</details>

## Related

- [Graphs and how to store them](graphs-and-how-to-store-them.md): building the adjacency list, grids as graphs, and neighbours from a rule.
- [Topological sort](topological-sort.md): BFS on in-degrees and DFS with three states, for ordering and finding cycles.
- [Union-find](union-find.md): connected components without a search, as edges arrive.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): why deep DFS fails, and how an explicit stack replaces recursion.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `deque` in Python and a queue with a head index in TypeScript.
- [Stacks](../05-stack/stacks.md): the stack that drives an iterative DFS.
- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the visited set, the distance map and the map from original to copy.
- [Tries](../09-tries/tries.md): DFS on a grid of letters, guided by a trie.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): the same two searches on a tree, where no visited set is needed; BFS there is level order.
- [Backtracking](../11-backtracking/backtracking.md): a DFS over choices that undoes each one on the way back.
- [Shortest paths: Dijkstra and Bellman-Ford](../13-advanced-graphs/shortest-paths-dijkstra-and-bellman-ford.md): shortest paths when edges have different weights, where BFS no longer works.
- [Web crawler](../../system-design/03-case-studies/web-crawler.md): breadth-first search over the web's links at scale.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): the fewest-jumps problem, solved level by level like a BFS.
- [Grid and two-sequence DP](../15-2d-dynamic-programming/grid-and-two-sequence-dp.md): grid DFS with memoisation, for the longest increasing path.
- [Matrix techniques](../18-math-and-geometry/matrix-techniques.md): other in-place grid work: rotation, spiral order and markers stored in the grid.

## References

- [Lecture 9: Breadth-First Search, MIT 6.006 Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-9-breadth-first-search/): BFS, shortest paths in unweighted graphs, and its O(V + E) cost.
- [Lecture 10: Depth-First Search, MIT 6.006 Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-10-depth-first-search/): DFS, reachability, and full graph search.
- [Undirected Graphs, Algorithms, 4th edition (Sedgewick and Wayne)](https://algs4.cs.princeton.edu/41graph/): DFS, BFS and connected components, with code.
- [breadth-first search (NIST DADS)](https://xlinux.nist.gov/dads/HTML/breadthfirst.html) and [depth-first search (NIST DADS)](https://xlinux.nist.gov/dads/HTML/depthfirst.html): short definitions of both searches.
- [collections.deque (Python docs)](https://docs.python.org/3/library/collections.html#collections.deque): the queue with O(1) appends and pops at both ends.
- [sys.setrecursionlimit (Python docs)](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit): the recursion limit that deep DFS runs into.
- [NeetCode roadmap](https://neetcode.io/roadmap): the topic order and the problems for this topic.
