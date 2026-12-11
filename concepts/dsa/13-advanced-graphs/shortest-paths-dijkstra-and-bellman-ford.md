---
title: "Shortest paths: Dijkstra and Bellman-Ford"
track: dsa
section: 13-advanced-graphs
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Shortest paths: Dijkstra and Bellman-Ford

> **TL;DR:** In a weighted graph the shortest path is the one with the smallest total weight, not the fewest edges, so BFS no longer finds it. **Dijkstra's algorithm** settles nodes from the closest outwards, using a min-heap: O((V + E) log V), but only when no weight is negative. **Bellman-Ford** relaxes every edge V − 1 times: O(V · E). It's slower, but it handles negative weights, detects negative cycles, and, stopped after k + 1 rounds, gives the cheapest path with at most k + 1 edges.

## Why it matters

Maps, network routing, flight prices and game moves are all graphs where each edge has a cost: a distance, a delay, a price. The question "what's the cheapest way from here to there?" comes up again and again, and the wording of the problem tells you which tool fits:

| The problem says… | Use |
|---|---|
| fewest moves or steps, every edge the same | BFS |
| least total time, cost or distance, no negative weights | Dijkstra |
| at most k stops, at most k edges | Bellman-Ford for k + 1 rounds |
| negative weights, or "can the cost drop forever?" | Bellman-Ford |
| the path whose worst step is as small as possible | Dijkstra with `max` in place of `+` |
| distances between every pair of nodes, few nodes | Floyd-Warshall, O(V³) |

V is the number of nodes (vertices) and E the number of edges.

## How it works

### Relaxing an edge

Both algorithms keep `dist[v]`, the cheapest cost found so far from the source to `v`, starting at 0 for the source and infinity for the rest. The one step they share is **relaxing** an edge `u → v` with weight `w`:

```
if dist[u] + w < dist[v]:
    dist[v] = dist[u] + w      # going through u is cheaper
```

Relaxing never makes a distance wrong; it only makes it smaller once a cheaper route is known. The algorithms differ in the order they relax edges, and that order decides how much work they do.

### Dijkstra: settle the closest node next

1. Set `dist[source] = 0` and push `(0, source)` on a min-heap.
2. Pop the smallest `(d, u)`. If `d > dist[u]`, it's an outdated entry: skip it.
3. Otherwise `u` is **settled**: `d` is its final distance. Relax every edge leaving `u`, and push `(dist[v], v)` for each one that improved.
4. Repeat until the heap is empty, or until the target is popped.

Why the popped node is final: every node still in the heap is at least `d` away, and any other route to `u` has to pass through one of them. With no negative weights, adding more edges can't bring that route back under `d`. This greedy argument is the whole algorithm, and it's exactly what a negative edge breaks.

![A directed graph with weights: A to C costs 1, C to B 2, B to D 1, D to E 3, plus dashed edges A to B 4, C to D 5 and C to E 8; each node shows its final distance from A: A 0, C 1, B 3, D 4, E 7](diagrams/dijkstra-example.drawio.svg)

The blue edges are the shortest-path tree: each node's distance comes from one edge out of a closer node, and every dashed edge lost to a cheaper route.

The run from A on this graph, with ties popped in letter order:

| Pop | What happens | Heap after |
|---|---|---|
| (0, A) | A = 0. Relax: B 4, C 1 | (1, C), (4, B) |
| (1, C) | C = 1. Relax: B 1 + 2 = 3 beats 4, D 6, E 9 | (3, B), (4, B), (6, D), (9, E) |
| (3, B) | B = 3. Relax: D 3 + 1 = 4 beats 6 | (4, B), (4, D), (6, D), (9, E) |
| (4, B) | Outdated: 4 > dist[B] = 3. Skip | (4, D), (6, D), (9, E) |
| (4, D) | D = 4. Relax: E 4 + 3 = 7 beats 9 | (6, D), (7, E), (9, E) |
| (6, D) | Outdated. Skip | (7, E), (9, E) |
| (7, E) | E = 7 | (9, E) |
| (9, E) | Outdated. Skip | empty |

**Outdated entries.** A binary heap can't lower the priority of an item already inside it. So when `dist[v]` improves, push a new entry and leave the old one where it is; when the old one reaches the top, `d > dist[v]` gives it away. This is the lazy deletion from [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md). The heap may hold up to E entries, so the cost is O(E log E), which is the same as O(E log V) because E ≤ V².

**Dense graphs.** When almost every pair of nodes has an edge, E is close to V², and a heap is overkill. Keep `dist` in an array, and at each step scan it for the closest unsettled node: V scans of V items, O(V²), with no heap at all.

### Why a negative weight breaks Dijkstra

Take A → B costing 2, A → C costing 5 and C → B costing −4. Dijkstra pops A, then B at distance 2, and settles it. But A → C → B costs 5 − 4 = 1. The proof's step "adding edges can't make a route cheaper" is false with −4, so a settled node isn't final any more. Versions that let a node be updated again after it's popped can find 1, but then a node may be processed many times, and the O(E log V) bound is gone.

### Bellman-Ford: relax every edge, V − 1 times

1. Set `dist[source] = 0` and every other distance to infinity.
2. Repeat V − 1 times: relax every edge, in any order.
3. Relax every edge once more. If anything still improves, the graph has a **negative cycle** reachable from the source: going round it lowers the cost without end, so no shortest path exists.

Why V − 1 rounds: a shortest path never needs to repeat a node, so it has at most V − 1 edges. After round `i`, every node whose shortest path uses at most `i` edges already has its final distance, because each round extends the known shortest paths by at least one more edge. You can stop early after a round that changes nothing. Each round costs O(E), so the total is O(V · E).

### At most k edges: read the previous round

With a limit on the number of edges, as in "at most k stops" (k stops means k + 1 flights), run exactly k + 1 rounds. The rule that makes it work: **each round reads a copy of the previous round's distances**. After round `i`, `dist[v]` is then the cheapest cost using at most `i` edges.

Updating in place breaks the count. With the flights 0 → 1 → 2 → 3 at price 1 each, a direct 0 → 3 at price 10, and k = 0, one in-place round over the edges in that order sets 1 to 1, then 2 to 2 using the value it just wrote, then 3 to 3: a three-flight trip in a round that should allow one. Reading from a copy gives the right answer, 10.

The rounds for flights 0 → 1 (100), 1 → 2 (100), 2 → 3 (100), 0 → 2 (350) and 0 → 3 (500), from city 0:

| After round | At most this many flights | City 0 | City 1 | City 2 | City 3 |
|---|---|---|---|---|---|
| 0 | 0 | 0 | ∞ | ∞ | ∞ |
| 1 | 1 | 0 | 100 | 350 | 500 |
| 2 | 2 | 0 | 100 | 200 | 450 |
| 3 | 3 | 0 | 100 | 200 | 300 |

With one stop allowed (two rounds) the cheapest trip to city 3 is 450; with two stops it's 300. This costs O(k · E).

Plain Dijkstra doesn't fit a stop limit: it settles a city by its cheapest cost, but the cheapest way in may already have used too many stops, while a dearer way with fewer stops could still go on to the target. Dijkstra over pairs `(city, flights used)` works, at the price of k times as many states.

### Minimax paths: when the cost is the worst step

Sometimes a path costs its **highest** edge or cell, not the sum: the lowest water level that lets you swim across a grid, or the smallest effort when effort is the biggest height difference along the way. Dijkstra still works, with one change in the relaxation:

```python
new_cost = max(cost, weight)    # instead of cost + weight
```

The proof only needs one fact: extending a path never makes its cost smaller. That holds for `max` just as it holds for adding a non-negative weight. Two other ways solve the same problems: [binary search on the answer](../06-binary-search/binary-search-on-the-answer.md) (can you get across with a limit of t? check with BFS or DFS), or adding cells in increasing order with union-find until the start and the end join.

### Which algorithm when

| Algorithm | Negative weights | Time | Use it when |
|---|---|---|---|
| BFS | n/a: every edge counts 1 | O(V + E) | All edges cost the same |
| Dijkstra with a heap | No | O((V + E) log V) | Non-negative weights: the default |
| Dijkstra with an array | No | O(V²) | Non-negative weights, dense graph |
| Bellman-Ford | Yes, and finds negative cycles | O(V · E) | Negative weights, or a limit on the number of edges |
| Floyd-Warshall | Yes | O(V³) | Every pair of nodes, V up to a few hundred |

## In practice

The TypeScript versions use the `Heap` class from [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md), whose constructor takes a function that says which of two items comes out first. The graphs come as a list of edges `[u, v, w]` with nodes numbered from 0, the usual interview format; the first step is always to build an adjacency list.

**Dijkstra from one source:**

```python
import heapq

def dijkstra(n: int, edges: list[list[int]], src: int) -> list[float]:
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((v, w))
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]                     # (distance, node)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                      # outdated entry: u was settled for less
        for v, w in graph[u]:
            if d + w < dist[v]:           # relax u -> v
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return dist

# A = 0, B = 1, C = 2, D = 3, E = 4: the graph in the diagram
edges = [[0, 2, 1], [0, 1, 4], [2, 1, 2], [2, 3, 5], [2, 4, 8], [1, 3, 1], [3, 4, 3]]
print(dijkstra(5, edges, 0))  # [0, 3, 1, 4, 7]
```

```typescript
function dijkstra(n: number, edges: number[][], src: number): number[] {
  const graph: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) graph[u].push([v, w]);
  const dist = new Array<number>(n).fill(Infinity);
  dist[src] = 0;
  const heap = new Heap<[number, number]>((x, y) => x[0] < y[0]); // [distance, node]
  heap.push([0, src]);
  while (heap.size > 0) {
    const [d, u] = heap.pop()!;
    if (d > dist[u]) continue;                 // outdated entry
    for (const [v, w] of graph[u]) {
      if (d + w < dist[v]) {                   // relax u -> v
        dist[v] = d + w;
        heap.push([d + w, v]);
      }
    }
  }
  return dist;
}

const edges = [[0, 2, 1], [0, 1, 4], [2, 1, 2], [2, 3, 5], [2, 4, 8], [1, 3, 1], [3, 4, 3]];
console.log(dijkstra(5, edges, 0)); // [ 0, 3, 1, 4, 7 ]
```

To return the path and not just its cost, set `prev[v] = u` each time an edge improves `dist[v]`, then follow `prev` back from the target and reverse the list. Unreachable nodes keep infinity; turn it into `-1` or whatever the problem asks for.

**Bellman-Ford, with negative cycle detection:**

```python
def bellman_ford(n: int, edges: list[list[int]], src: int) -> list[float] | None:
    dist = [float("inf")] * n
    dist[src] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            break                         # nothing moved: every distance is final
    for u, v, w in edges:
        if dist[u] + w < dist[v]:
            return None                   # still improving: a negative cycle
    return dist

print(bellman_ford(3, [[0, 1, 2], [0, 2, 5], [2, 1, -4]], 0))  # [0, 1, 5]
print(bellman_ford(3, [[0, 1, 1], [1, 2, -2], [2, 1, 1]], 0))  # None
```

```typescript
function bellmanFord(n: number, edges: number[][], src: number): number[] | null {
  const dist = new Array<number>(n).fill(Infinity);
  dist[src] = 0;
  for (let round = 0; round < n - 1; round++) {
    let changed = false;
    for (const [u, v, w] of edges) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        changed = true;
      }
    }
    if (!changed) break;                       // every distance is final
  }
  for (const [u, v, w] of edges) {
    if (dist[u] + w < dist[v]) return null;    // a negative cycle
  }
  return dist;
}

console.log(bellmanFord(3, [[0, 1, 2], [0, 2, 5], [2, 1, -4]], 0)); // [ 0, 1, 5 ]
console.log(bellmanFord(3, [[0, 1, 1], [1, 2, -2], [2, 1, 1]], 0)); // null
```

The first call is the graph from "Why a negative weight breaks Dijkstra": Bellman-Ford finds the cost of 1 to node 1 that Dijkstra misses. Python's infinity stays infinity when a negative number is added, and so does JavaScript's `Infinity`, so unreachable nodes never relax anything.

**Cheapest cost with at most `max_edges` edges:**

```python
def cheapest_within(n: int, edges: list[list[int]], src: int, dst: int, max_edges: int) -> float:
    cost = [float("inf")] * n
    cost[src] = 0
    for _ in range(max_edges):
        nxt = cost[:]                     # this round writes here and reads only `cost`
        for u, v, w in edges:
            if cost[u] + w < nxt[v]:
                nxt[v] = cost[u] + w
        cost = nxt
    return cost[dst]

flights = [[0, 1, 100], [1, 2, 100], [2, 3, 100], [0, 2, 350], [0, 3, 500]]
print(cheapest_within(4, flights, 0, 3, 2), cheapest_within(4, flights, 0, 3, 3))  # 450 300
```

```typescript
function cheapestWithin(n: number, edges: number[][], src: number, dst: number, maxEdges: number): number {
  let cost = new Array<number>(n).fill(Infinity);
  cost[src] = 0;
  for (let round = 0; round < maxEdges; round++) {
    const next = [...cost];                    // write here, read only `cost`
    for (const [u, v, w] of edges) {
      if (cost[u] + w < next[v]) next[v] = cost[u] + w;
    }
    cost = next;
  }
  return cost[dst];
}

const flights = [[0, 1, 100], [1, 2, 100], [2, 3, 100], [0, 2, 350], [0, 3, 500]];
console.log(cheapestWithin(4, flights, 0, 3, 2), cheapestWithin(4, flights, 0, 3, 3)); // 450 300
```

### Which problems use it

| Problem | What the algorithm does |
|---|---|
| Network Delay Time | Dijkstra from the starting node; the answer is the largest distance, or −1 if a node is never reached |
| Swim in Rising Water | Dijkstra on the grid, with `max(time, height)` in place of a sum |
| Cheapest Flights Within K Stops | Bellman-Ford for k + 1 rounds, each round reading a copy of the last |

## Pitfalls

- **Marking a node done when it's pushed.** A node's distance is final only when it's *popped*. Marking it when it's first pushed fixes the first distance found, which may not be the shortest: in the diagram, B would be stuck at 4.
- **Dijkstra with a negative weight.** It returns an answer, just a wrong one. Check the constraints for weights below 0 before choosing it.
- **No check for outdated entries.** Without `if d > dist[u]: continue`, an outdated pop relaxes all of `u`'s edges again. The answer stays right, but the work can grow far past O(E log V).
- **Updating in place with a limit on edges.** In the k-stops version, reading values written in the same round lets one round chain several edges. Read from the previous round's copy.
- **Counting stops as edges.** k stops means k + 1 flights, so k + 1 rounds.
- **Nodes numbered from 1.** Size the arrays `n + 1` and leave index 0 out when you take the largest distance, or it counts as unreachable.
- **Stopping when the target is pushed.** The first time a node is pushed its cost may still drop. Stop when the target is popped.

## Self-check

1. Why does BFS find shortest paths when every edge costs 1, but not when weights differ?
2. In Dijkstra, why is a node's distance final when it's popped, and not when it's first pushed?
3. A graph has 10⁴ nodes and 10⁸ edges, almost every pair joined. Which version of Dijkstra do you use, and why?
4. In "at most k stops", what goes wrong if each Bellman-Ford round updates `dist` in place?
5. Why does Dijkstra still work when a path's cost is its highest step instead of its sum?

<details>
<summary>Answers</summary>

1. BFS visits nodes in order of the number of edges from the source, which is the cost when every edge costs 1. With weights, a path with more edges can be cheaper: A → C → B costing 1 + 2 beats a direct A → B costing 4, but BFS reaches B first through the direct edge.
2. When `(d, u)` is popped, every other heap entry is at least `d`, and any other route to `u` must go through a node in the heap; with non-negative weights it can't end up cheaper than `d`. When a node is first pushed, a cheaper route through a node not yet popped may still exist, as with B in the diagram (pushed at 4, final at 3).
3. The array version, O(V²) = 10⁸ steps. The heap version costs O(E log V), about 10⁸ × 14, and the heap can hold up to E entries.
4. A distance written earlier in the same round can be used again in that round, so a single round may add several edges to a path. Then `dist[v]` after round `i` may use more than `i` edges, and the answer can break the stop limit.
5. The proof needs only that extending a path never lowers its cost. `max(cost, height)` is at least `cost`, just as `cost + w` is when `w ≥ 0`. So the first time a node is popped, no other route can reach it with a lower worst step.

</details>

## Related

- [Heaps and priority queues](../10-heap-priority-queue/heaps-and-priority-queues.md): the min-heap behind Dijkstra, lazy deletion, and the TypeScript `Heap` class used above.
- [Minimum spanning trees: Prim and Kruskal](minimum-spanning-trees-prim-and-kruskal.md): Prim's algorithm looks like Dijkstra, but ranks nodes by one edge instead of a whole path.
- [Binary search on the answer](../06-binary-search/binary-search-on-the-answer.md): the other way to solve minimax paths, by testing a limit with BFS or DFS.
- [Big-O: time and space complexity](../01-foundations/big-o-time-and-space-complexity.md): reading costs such as O((V + E) log V) and O(V · E).
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): BFS, the shortest path when every edge costs the same, and the reachability check used when binary searching a minimax path.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): turning a list of edges into an adjacency list of (neighbour, weight) pairs.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): the general idea behind Dijkstra's closest-first choice.

## References

- [A note on two problems in connexion with graphs (E. W. Dijkstra, 1959)](https://ir.cwi.nl/pub/9256): the original paper, with the shortest-path algorithm and a minimum spanning tree algorithm.
- [MIT 6.006 Lecture 13: Dijkstra](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-13-dijkstra/): the algorithm for non-negative weights, why it needs them, and a worked example.
- [MIT 6.006 Lecture 12: Bellman-Ford](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-12-bellman-ford/): shortest paths when weights can be negative, and finding negative cycles.
- [Shortest Paths (Sedgewick and Wayne, Algorithms, 4th edition)](https://algs4.cs.princeton.edu/44sp/): edge relaxation, Dijkstra, Bellman-Ford and negative cycles, with Java code.
- [heapq: Heap queue algorithm (Python docs)](https://docs.python.org/3/library/heapq.html): the min-heap functions, and the notes on priority queues with entries that are removed or changed.
