---
title: Eulerian paths
track: dsa
section: 13-advanced-graphs
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Eulerian paths

> **TL;DR:** An Eulerian path uses every edge of a graph exactly once; an Eulerian circuit also ends where it started. Whether one exists depends only on degrees: in a directed graph, every node has as many edges in as out, except at most one start with one extra edge out and one end with one extra edge in. **Hierholzer's algorithm** builds the path in O(E): walk along unused edges until you're stuck, and write each node down only when it has no unused edges left. The list comes out backwards, so reverse it at the end.

## Why it matters

Graph theory began with this question. In 1736 Euler showed that nobody could walk through the city of Königsberg crossing each of its seven bridges exactly once, by looking only at how many bridges touched each piece of land. The same question comes back as rebuilding a trip from a pile of used tickets, drawing a figure without lifting the pen, chaining dominoes, or assembling a DNA sequence from overlapping fragments.

The wording to look for: "use every ticket (edge, pair, domino) exactly once", "rebuild the sequence from its pairs". Don't confuse it with a **Hamiltonian** path, which visits every *node* exactly once. That one has no known fast algorithm. The Eulerian question is about *edges*, and it takes linear time.

## How it works

### When a path exists

Each time a walk passes through a node, it uses one edge to come in and one to go out. Edges at a node therefore come in pairs, except at the two ends of the walk. That gives the whole rule:

| Graph | Eulerian circuit | Eulerian path (not a circuit) |
|---|---|---|
| Directed | Every node: edges in = edges out | One node with one more out than in (the start), one with one more in than out (the end), all others equal |
| Undirected | Every node has an even number of edges | Exactly two nodes with an odd number: the path runs from one to the other |

On top of the degrees, all the edges must be connected to each other: nodes with no edges don't matter, but two separate groups of edges can't be covered by one walk. Königsberg had four pieces of land, all touching an odd number of bridges, so no walk could work.

### Why walking greedily fails

![Four flight tickets: JFK to SEA, SEA to LAX, LAX to JFK and JFK to ATL, numbered in the order the full trip uses them, ending at ATL](diagrams/itinerary-example.drawio.svg)

From JFK, the first ticket in alphabetical order goes to ATL, a dead end that strands the loop through SEA and LAX; the only trip that uses all four tickets goes round the loop first and ends at ATL.

A plain walk that takes any unused edge can get stuck at a dead end with edges left over. Backtracking would undo the last moves and try another edge, but in the worst case that tries a huge number of walks. Hierholzer's algorithm never undoes anything.

### Hierholzer's algorithm

1. Start at the start node: the one with an extra edge out (or an odd number of edges, if undirected), or any node with edges when a circuit exists. Push it on a stack.
2. Look at the node on top of the stack. If it still has an unused edge, take that edge, remove it from the graph, and push the node it leads to.
3. If it has no unused edges, it's stuck: pop it and append it to the output.
4. Repeat until the stack is empty, then reverse the output.

Why it works: the first node to get stuck can only be the end of the path, because every other node has its edges in pairs and can always be left again. So the end of the path is written first, and the output is the path backwards. When the walk gets stuck early, as at ATL above, the stack falls back to a node that still has unused edges. Those edges form a loop that comes back to that same node, and walking it now splices the loop into the path before the part that's already written.

The run from JFK on the tickets above, taking each node's alphabetically first edge:

| Stack | Step | Output so far |
|---|---|---|
| JFK | Take JFK → ATL | |
| JFK, ATL | ATL has no edges: pop it | ATL |
| JFK | Take JFK → SEA | ATL |
| JFK, SEA | Take SEA → LAX | ATL |
| JFK, SEA, LAX | Take LAX → JFK | ATL |
| JFK, SEA, LAX, JFK | JFK has no edges left: pop | ATL, JFK |
| JFK, SEA, LAX | Pop LAX, then SEA, then JFK | ATL, JFK, LAX, SEA, JFK |

Reversed: JFK, SEA, LAX, JFK, ATL. ATL, the dead end, ends up last, where it belongs.

**The smallest order.** When several paths exist and the problem wants the one that comes first alphabetically, always take the smallest unused edge. Hierholzer then gives exactly that path: a dead end taken too early is pushed to the end of the output, as ATL was, and every other choice was the smallest one possible. Sort each node's list in reverse and take from the end, so each step is an O(1) `pop()`.

**Cost.** Each edge is pushed once and each node is popped once per visit, so the walk is O(E), plus O(E log E) when the edges must be sorted. The stack and the adjacency lists take O(V + E) memory.

## In practice

Both versions take a list of directed edges `[from, to]`, find the start from the degrees, and return the path that's first alphabetically, or nothing when no path uses every edge.

```python
from collections import defaultdict

def euler_path(edges: list[list[str]]) -> list[str] | None:
    graph = defaultdict(list)
    diff = defaultdict(int)               # edges out minus edges in
    for u, v in edges:
        graph[u].append(v)
        diff[u] += 1
        diff[v] -= 1
    if any(abs(d) > 1 for d in diff.values()):
        return None
    starts = [u for u, d in diff.items() if d == 1]
    if len(starts) > 1:
        return None
    start = starts[0] if starts else min(graph)   # a circuit can start at any node with edges
    for u in graph:
        graph[u].sort(reverse=True)       # smallest last, so pop() takes it in O(1)
    out, stack = [], [start]
    while stack:
        u = stack[-1]
        if graph[u]:
            stack.append(graph[u].pop())  # walk an unused edge
        else:
            out.append(stack.pop())       # stuck: u is finished
    if len(out) != len(edges) + 1:
        return None                       # some edges were never reached
    return out[::-1]

print(euler_path([["JFK", "SEA"], ["SEA", "LAX"], ["LAX", "JFK"], ["JFK", "ATL"]]))
# ['JFK', 'SEA', 'LAX', 'JFK', 'ATL']
print(euler_path([["b", "c"], ["c", "a"], ["a", "b"]]))  # ['a', 'b', 'c', 'a']
print(euler_path([["a", "b"], ["a", "c"]]))               # None: a has two extra edges out
```

```typescript
function eulerPath(edges: string[][]): string[] | null {
  const graph = new Map<string, string[]>();
  const diff = new Map<string, number>();          // edges out minus edges in
  for (const [u, v] of edges) {
    if (!graph.has(u)) graph.set(u, []);
    graph.get(u)!.push(v);
    diff.set(u, (diff.get(u) ?? 0) + 1);
    diff.set(v, (diff.get(v) ?? 0) - 1);
  }
  if ([...diff.values()].some((d) => Math.abs(d) > 1)) return null;
  const starts = [...diff.keys()].filter((u) => diff.get(u) === 1);
  if (starts.length > 1) return null;
  const start = starts.length ? starts[0] : [...graph.keys()].sort()[0];
  for (const list of graph.values()) list.sort().reverse(); // smallest last
  const out: string[] = [];
  const stack = [start];
  while (stack.length > 0) {
    const next = graph.get(stack[stack.length - 1]);
    if (next && next.length > 0) stack.push(next.pop()!);  // walk an unused edge
    else out.push(stack.pop()!);                            // stuck: finished
  }
  if (out.length !== edges.length + 1) return null;         // some edges never reached
  return out.reverse();
}

console.log(eulerPath([["JFK", "SEA"], ["SEA", "LAX"], ["LAX", "JFK"], ["JFK", "ATL"]]));
// [ 'JFK', 'SEA', 'LAX', 'JFK', 'ATL' ]
console.log(eulerPath([["b", "c"], ["c", "a"], ["a", "b"]])); // [ 'a', 'b', 'c', 'a' ]
console.log(eulerPath([["a", "b"], ["a", "c"]]));             // null
```

**The recursive form** is shorter and does the same thing: the call stack replaces the explicit one.

```python
def visit(u: str) -> None:
    while graph[u]:
        visit(graph[u].pop())
    out.append(u)                         # written after all its edges are used
```

```typescript
function visit(u: string): void {
  const next = graph.get(u) ?? [];
  while (next.length > 0) visit(next.pop()!);
  out.push(u);                                     // written after all its edges are used
}
```

Each edge adds one level of recursion. That's fine for a few hundred edges, but Python stops at about 1000 levels by default, so for big inputs use the loop with a stack.

**Undirected graphs.** Store each edge in both nodes' lists with an id, and keep a `used` array: when you take an edge from one end, mark its id so the other end skips it.

### Which problems use it

| Problem | What the algorithm does |
|---|---|
| Reconstruct Itinerary | Hierholzer from JFK, taking each airport's alphabetically smallest ticket first; reverse the output |

## Pitfalls

- **Writing nodes down as you walk.** Appending each node when you arrive gives the greedy walk, which breaks at dead ends. Append a node when it's stuck, then reverse.
- **Forgetting to reverse.** The output is built from the end of the path back to the start.
- **Removing edges slowly.** `list.pop(0)` or `list.remove(x)` costs O(degree) each time. Sort in reverse and `pop()` from the end, or use a heap per node.
- **Treating repeated edges as one.** Two tickets on the same route are two edges. Keep them in a list, not a set.
- **Starting at the wrong node.** For a path that isn't a circuit, the start is forced: the node with one more edge out than in. Starting anywhere else leaves edges unused.
- **Deep recursion in Python.** The recursive version goes one level deeper per edge; with thousands of edges it hits the recursion limit.

## Self-check

1. In a directed graph whose edges are all connected, four nodes have (edges out − edges in) equal to +1, −1, 0 and 0. Is there an Eulerian path, and where does it start and end?
2. Why does Hierholzer's algorithm append a node only when it has no unused edges, and why must the output be reversed?
3. On the tickets in the diagram, what does a greedy walk that always takes the smallest edge do, and how does Hierholzer recover without backtracking?
4. What's the difference between an Eulerian path and a Hamiltonian path, and why does it matter in an interview?
5. Why can't an undirected graph with exactly one node of odd degree exist?

<details>
<summary>Answers</summary>

1. Yes. It starts at the node with +1, which has one edge out left over, and ends at the node with −1.
2. A node with no unused edges can't be left again, so the first node stuck is the last node of the path, the next one stuck is the one before it, and so on. The output is the path from its end back to its start, hence the reverse.
3. It flies JFK → ATL and is stuck with three tickets left. Hierholzer writes ATL down as the end of the path, steps back to JFK, which still has unused tickets, and walks the loop JFK → SEA → LAX → JFK from there. That loop lands in front of ATL in the final path.
4. Eulerian uses every edge once; Hamiltonian visits every node once. Eulerian is solved in O(E) by Hierholzer. Hamiltonian is NP-complete, so you'd need backtracking or exponential-time DP. Reading which one the problem asks for decides the whole approach.
5. Every edge adds 1 to the degree of each of its two ends, so the degrees add up to twice the number of edges, an even number. A sum of numbers where exactly one is odd is odd. So odd-degree nodes always come in pairs.

</details>

## Related

- [Backtracking](../11-backtracking/backtracking.md): the slower way to rebuild an itinerary, by trying an edge and undoing it at a dead end.
- [Shortest paths: Dijkstra and Bellman-Ford](shortest-paths-dijkstra-and-bellman-ford.md): the other way to move along weighted edges: the cheapest route, not every edge.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): why the recursive version needs one stack frame per edge, and how a loop with a stack avoids the limit.
- [Graphs and how to store them](../12-graphs/graphs-and-how-to-store-them.md): directed and undirected edges, degrees, and the adjacency lists Hierholzer walks.
- [Topological sort](../12-graphs/topological-sort.md): ordering a directed graph by its dependencies, as Alien Dictionary needs.

## References

- [Solutio problematis ad geometriam situs pertinentis (L. Euler, 1736, Euler Archive E53)](https://scholarlycommons.pacific.edu/euler-works/53/): the Königsberg bridge paper, which settles the question by counting the edges at each node.
- [EulerianPath.java (Sedgewick and Wayne, Algorithms, 4th edition)](https://algs4.cs.princeton.edu/41graph/EulerianPath.java.html): an Eulerian path in an undirected graph, starting from an odd-degree node, with an edge-used flag for each edge.
- [DirectedEulerianPath.java (Sedgewick and Wayne, Algorithms, 4th edition)](https://algs4.cs.princeton.edu/42digraph/DirectedEulerianPath.java.html): the directed version, starting from the node with more edges out than in.
