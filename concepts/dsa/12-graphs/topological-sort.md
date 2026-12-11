---
title: Topological sort
track: dsa
section: 12-graphs
group: Algorithm
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Topological sort

> **TL;DR:** A topological order lists the nodes of a directed graph so that every edge points forward: each task comes after everything it depends on. Such an order exists exactly when the graph has no cycle, that is, when it's a DAG (directed acyclic graph). **Kahn's algorithm** counts each node's incoming edges (its in-degree), starts from the nodes with none, and keeps taking a ready node and lowering the counts of the nodes that wait for it; if some nodes never become ready, there's a cycle. The **DFS** method lists each node when its search finishes and reverses that list, and it finds a cycle when it meets a node that is still in progress. Both run in O(V + E).

## Why it matters

Whenever things must happen in an order (courses with prerequisites, build steps, package installs, spreadsheet cells that use other cells), the rules form a directed graph, and the questions are always the same two: "can it all be done?" and "in what order?". "Can it be done" is "does the graph have a cycle?", and "in what order" is a topological sort. The same search tells you both at once, in linear time.

## How it works

### Point the edges from "before" to "after"

Draw an edge u → v when u must come before v. For a course list where `[a, b]` means "b before a", that's the edge **b → a**. With the edges this way round, a node's **in-degree** (edges coming into it) is the number of things it still waits for, and a node with in-degree 0 is ready to go.

![Six courses with their prerequisites: Programming and Discrete maths need nothing; Data structures needs Programming; Algorithms needs Data structures and Discrete maths; Databases needs Data structures; Systems design needs Algorithms and Databases](diagrams/course-order-kahn.drawio.svg)

The two green courses need nothing and can start right away. Every arrow goes from a course to one that needs it, so any order that follows the arrows forward works, and there's more than one: 0, 2, 1, 3, 4, 5 and 2, 0, 1, 4, 3, 5 are both valid.

### Kahn's algorithm: keep taking what's ready

1. Build the graph and count each node's in-degree.
2. Put every node with in-degree 0 in a queue.
3. Take a node from the queue and add it to the order. For each node that waits for it, lower its in-degree by 1; when that reaches 0, it's ready: add it to the queue.
4. When the queue is empty, check the length of the order. If it holds every node, it's a valid order. If not, the missing nodes are on a cycle, or wait for one: they never reach in-degree 0.

```python
from collections import deque

def course_order(n: int, prerequisites: list[list[int]]) -> list[int]:
    """[a, b] means b before a. Returns a valid order, or [] if there's a cycle."""
    graph = [[] for _ in range(n)]
    indegree = [0] * n
    for a, b in prerequisites:
        graph[b].append(a)                 # edge b -> a: b comes first
        indegree[a] += 1                   # a waits for one more course
    queue = deque(u for u in range(n) if indegree[u] == 0)   # ready from the start
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in graph[u]:
            indegree[v] -= 1               # v waits for one course fewer
            if indegree[v] == 0:
                queue.append(v)            # everything v needs is done
    return order if len(order) == n else []   # someone never got ready: a cycle


pre = [[1, 0], [3, 1], [3, 2], [4, 1], [5, 3], [5, 4]]
print(course_order(6, pre))               # [0, 2, 1, 3, 4, 5]
print(course_order(6, pre + [[0, 5]]))    # []: 0 now needs 5, which needs 0 through 1 and 3
```

```typescript
function courseOrder(n: number, prerequisites: number[][]): number[] {
  const graph: number[][] = Array.from({ length: n }, () => []);
  const indegree = new Array(n).fill(0);
  for (const [a, b] of prerequisites) {
    graph[b].push(a);                     // edge b -> a: b comes first
    indegree[a]++;                        // a waits for one more course
  }
  const queue: number[] = [];
  for (let u = 0; u < n; u++) if (indegree[u] === 0) queue.push(u); // ready from the start
  for (let head = 0; head < queue.length; head++) {
    for (const v of graph[queue[head]]) {
      indegree[v]--;                      // v waits for one course fewer
      if (indegree[v] === 0) queue.push(v); // everything v needs is done
    }
  }
  return queue.length === n ? queue : [];  // the queue is the order; a cycle leaves nodes out
}

const pre = [[1, 0], [3, 1], [3, 2], [4, 1], [5, 3], [5, 4]];
console.log(courseOrder(6, pre));               // [0, 2, 1, 3, 4, 5]
console.log(courseOrder(6, [...pre, [0, 5]]));  // []: 0 now needs 5, which needs 0 through 1 and 3
```

In TypeScript the queue array with a head index never drops anything, so once the loop ends it already holds the order.

Tracing the example:

| Take | Order so far | In-degrees lowered | Newly ready | Queue after |
|---|---|---|---|---|
| (start) | | | 0, 2 | 0, 2 |
| 0 | 0 | 1: 1 → 0 | 1 | 2, 1 |
| 2 | 0, 2 | 3: 2 → 1 | | 1 |
| 1 | 0, 2, 1 | 3: 1 → 0, 4: 1 → 0 | 3, 4 | 3, 4 |
| 3 | 0, 2, 1, 3 | 5: 2 → 1 | | 4 |
| 4 | 0, 2, 1, 3, 4 | 5: 1 → 0 | 5 | 5 |
| 5 | 0, 2, 1, 3, 4, 5 | | | (empty) |

With the extra rule `[0, 5]`, course 0 starts at in-degree 1, so only 2 is ready. Taking 2 lowers 3 to 1, and then the queue is empty with one course out of six: the other five are stuck on the cycle 0 → 1 → 3 → 5 → 0.

If "can all the courses be finished?" is the only question, keep a counter instead of the list and compare it with n.

### DFS: finish order, reversed

A depth-first search from a node only finishes that node after it has finished everything reachable from it, so every node finishes **after** the nodes that must come after it. List nodes as they finish, then reverse the list, and every edge points forward.

To find cycles at the same time, each node has one of three states:

| State | Meaning | Reaching it from the current node means |
|---|---|---|
| 0, not seen | Not visited yet | Visit it |
| 1, in progress | On the current path: its search has started and not finished | **A cycle**: the path has come back to itself |
| 2, done | Finished, with everything after it | Nothing: it's already placed. Another path to the same node is fine |

```python
def course_order_dfs(n: int, prerequisites: list[list[int]]) -> list[int]:
    graph = [[] for _ in range(n)]
    for a, b in prerequisites:
        graph[b].append(a)
    state = [0] * n                        # 0 not seen, 1 in progress, 2 done
    finished = []

    def visit(u: int) -> bool:             # False if a cycle is found
        state[u] = 1
        for v in graph[u]:
            if state[v] == 1:
                return False               # back on the current path: a cycle
            if state[v] == 0 and not visit(v):
                return False
        state[u] = 2
        finished.append(u)                 # u is done after everything that follows it
        return True

    for u in range(n):
        if state[u] == 0 and not visit(u):
            return []
    return finished[::-1]


pre = [[1, 0], [3, 1], [3, 2], [4, 1], [5, 3], [5, 4]]
print(course_order_dfs(6, pre))             # [2, 0, 1, 4, 3, 5]
print(course_order_dfs(6, pre + [[0, 5]]))  # []
```

```typescript
function courseOrderDfs(n: number, prerequisites: number[][]): number[] {
  const graph: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of prerequisites) graph[b].push(a);
  const state = new Array(n).fill(0);      // 0 not seen, 1 in progress, 2 done
  const finished: number[] = [];
  const visit = (u: number): boolean => {  // false if a cycle is found
    state[u] = 1;
    for (const v of graph[u]) {
      if (state[v] === 1) return false;    // back on the current path: a cycle
      if (state[v] === 0 && !visit(v)) return false;
    }
    state[u] = 2;
    finished.push(u);                      // u is done after everything that follows it
    return true;
  };
  for (let u = 0; u < n; u++) if (state[u] === 0 && !visit(u)) return [];
  return finished.reverse();
}

console.log(courseOrderDfs(6, pre));             // [2, 0, 1, 4, 3, 5]
console.log(courseOrderDfs(6, [...pre, [0, 5]])); // []
```

The search from 0 goes 0 → 1 → 3 → 5, so 5 finishes first, then 3; then 1 → 4, whose next course 5 is already done, so 4 finishes, then 1 and 0. A new search from 2 finds 3 done and finishes 2. The finish list is 5, 3, 4, 1, 0, 2, and reversed it's 2, 0, 1, 4, 3, 5.

Two states are not enough. In a diamond, 0 → 1, 0 → 2, 1 → 3, 2 → 3, the search reaches 3 a second time through 2. With only "visited or not", that looks like a cycle; with three states, 3 is **done**, not in progress, so it's fine.

### Kahn or DFS?

| | Kahn (BFS on in-degrees) | DFS with three states |
|---|---|---|
| Code | A loop and a queue: no recursion | Recursive, shorter |
| Long chains (thousands of nodes in a row) | Fine | Can hit Python's recursion limit of about 1,000 |
| Finds a cycle | Fewer than V nodes come out | Meets a node in progress |
| Extras | Taking the queue one layer at a time gives "levels": the fewest rounds (semesters) when ready tasks can run together. A min-heap instead of a queue gives the smallest order in sorting order | The finish order is a building block for other algorithms, such as strongly connected components |

Both are O(V + E) time and O(V + E) space for the graph, plus O(V) for the in-degrees or states.

## In practice

- **Build systems and package managers** order their work this way: a target is built after the targets it depends on, and a package is installed after its dependencies. A dependency cycle is reported as an error, which is exactly the "fewer than V nodes" case.
- **Python has it built in:** `graphlib.TopologicalSorter` takes a map from each node to the nodes it depends on, and `static_order()` returns an order or raises `CycleError` naming a cycle.

  ```python
  from graphlib import TopologicalSorter

  ts = TopologicalSorter({1: [0], 3: [1, 2], 4: [1], 5: [3, 4]})   # node -> what it needs
  print(list(ts.static_order()))   # [0, 2, 1, 3, 4, 5]
  ```

  In an interview you'll usually be asked to write Kahn's algorithm yourself; mentioning `graphlib` shows you know the tool for real code. TypeScript has nothing similar built in.
- **"Several valid answers" is normal.** Any order that follows the edges counts, so a judge checks that your order obeys every rule, not that it matches one fixed list.

## Pitfalls

- **Edges the wrong way round.** For "can everything be finished?" direction doesn't matter (a cycle is a cycle either way), but for the order it does: edges from "after" to "before" give the order reversed. Decide once that u → v means "u first", and check it on the first example.
- **Leaving out nodes with no edges.** A course with no prerequisites and that nothing needs still belongs in the order. Start from all n nodes, not just the ones that appear in an edge.
- **Two states in the DFS.** A plain visited set reports a cycle on every diamond. Keep "in progress" separate from "done".
- **Forgetting the final check in Kahn's algorithm.** The loop ends quietly when the nodes on a cycle never become ready. Compare the order's length with n before returning it.
- **Recursion depth.** A chain of 2,000 courses means 2,000 nested `visit` calls in the DFS version, which Python refuses by default. Use Kahn's algorithm when chains can be long.

## Self-check

1. `[a, b]` means "b before a". Which way does the edge point, and what does a node's in-degree mean then?
2. In Kahn's algorithm, how do you know there is a cycle, and which nodes are left out?
3. Why does the DFS method reverse the finish order instead of using it as it is?
4. Why does the DFS need three states rather than a visited set? Give a graph where two states give the wrong answer.
5. Nine courses, no prerequisites at all. How many valid orders are there, and what does Kahn's algorithm return?
6. Tasks that are ready at the same time can run in parallel. How do you find the fewest rounds needed to finish them all?

<details>
<summary>Answers</summary>

1. b → a. A node's in-degree is then the number of prerequisites it has; it can be taken once all of them are done, which is when its in-degree has been lowered to 0.
2. The queue empties before all n nodes have been taken. The ones left out are the nodes on a cycle, plus every node that depends, directly or not, on a node of a cycle: none of them ever reaches in-degree 0.
3. A node finishes only after everything that must come after it has finished, so in finish order each node comes after the nodes that follow it. Reversing the list puts each node before them, which is the order wanted.
4. To tell "this node is on my current path" (a cycle) apart from "this node was finished earlier by another path" (fine). In the diamond 0 → 1, 0 → 2, 1 → 3, 2 → 3, the search reaches 3 again through 2; with only a visited set that looks like a cycle, but 3 is done, not in progress.
5. 9! = 362,880 orders, every one valid. Kahn's algorithm starts with all nine in the queue and returns them in the order they were added, 0 to 8.
6. Run Kahn's algorithm one layer at a time: the first layer is every node with in-degree 0, the next is every node made ready by the first layer, and so on. The number of layers is the fewest rounds, because each node can run only after the longest chain of prerequisites leading to it.

</details>

## Related

- [Graphs and how to store them](graphs-and-how-to-store-them.md): directed graphs, in-degree, DAGs, and which way to point the edges.
- [BFS and DFS on graphs and grids](bfs-and-dfs-on-graphs-and-grids.md): Kahn's algorithm is a BFS, and the DFS method is a DFS with finish times.
- [Union-find](union-find.md): cycle detection for undirected graphs, where direction doesn't matter.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): the recursion limit that long chains hit in the DFS version.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): `deque`, and a queue with a head index in TypeScript.
- [Fast and slow pointers](../07-linked-list/fast-and-slow-pointers.md): cycle detection in a linked list, where every node has one next.
- [Eulerian paths](../13-advanced-graphs/eulerian-paths.md): another ordering problem on a directed graph, decided by in- and out-degrees.
- [Grid and two-sequence DP](../15-2d-dynamic-programming/grid-and-two-sequence-dp.md): DP on a grid with no cycles, computed in topological order.

## References

- [Directed Graphs, Algorithms, 4th edition (Sedgewick and Wayne)](https://algs4.cs.princeton.edu/42digraph/): DAGs, cycle detection, and topological sort by reversed DFS postorder.
- [topological sort (NIST DADS)](https://xlinux.nist.gov/dads/HTML/topologicalSort.html) and [directed acyclic graph (NIST DADS)](https://xlinux.nist.gov/dads/HTML/directAcycGraph.html): definitions of the order and of the graphs that have one.
- [Lecture 10: Depth-First Search, MIT 6.006 Spring 2020](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-10-depth-first-search/): DFS finishing order, topological sort and cycle detection.
- [graphlib (Python docs)](https://docs.python.org/3/library/graphlib.html): `TopologicalSorter` and `CycleError`, a ready-made topological sort.
- [NeetCode roadmap](https://neetcode.io/roadmap): the topic order and the problems for this topic.
