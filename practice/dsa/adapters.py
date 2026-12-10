"""Node types for linked-list, tree and graph problems, and converters between them and plain JSON.

Solutions import the types they need, e.g. `from adapters import ListNode`. The harness converts test
arguments into these types before calling a solution, and converts results back to JSON afterwards.
"""

from __future__ import annotations

from collections import deque

MAX_NODES = 100_000  # a longer list or tree means a cycle the solution created by mistake


def expand(x):
    """Large inputs are written compactly in tests.json: {"$range": [start, stop, step]},
    {"$repeat": [value, count]} and {"$concat": [list, ...]} become plain lists."""
    if isinstance(x, list):
        return [expand(v) for v in x]
    if isinstance(x, dict) and len(x) == 1:
        (key, v), = x.items()
        if key == "$range":
            return list(range(*v))
        if key == "$repeat":
            return [expand(v[0]) for _ in range(v[1])]
        if key == "$concat":
            return [item for part in v for item in expand(part)]
    return x


class ListNode:
    def __init__(self, val: int = 0, next: ListNode | None = None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val: int = 0, left: TreeNode | None = None, right: TreeNode | None = None):
        self.val = val
        self.left = left
        self.right = right


class Node:
    """A graph node with a list of neighbours (Clone Graph)."""

    def __init__(self, val: int = 0, neighbors: list[Node] | None = None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


class RandomListNode:
    """A linked-list node with an extra pointer to any node or None (Copy List With Random Pointer)."""

    def __init__(self, val: int = 0, next: RandomListNode | None = None, random: RandomListNode | None = None):
        self.val = val
        self.next = next
        self.random = random


# ---- Linked lists: [1, 2, 3] <-> 1 -> 2 -> 3 --------------------------------------------------------


def to_linked_list(values: list[int]) -> ListNode | None:
    dummy = tail = ListNode()
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next


def from_linked_list(head: ListNode | None) -> list[int]:
    out = []
    while head is not None:
        out.append(head.val)
        if len(out) > MAX_NODES:
            raise ValueError("the returned list has a cycle")
        head = head.next
    return out


# ---- Binary trees: level order with null for a missing child, as LeetCode writes them ----------------


def to_tree(values: list[int | None]) -> TreeNode | None:
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue, i = deque([root]), 1
    while queue and i < len(values):
        node = queue.popleft()
        for side in ("left", "right"):
            if i < len(values) and values[i] is not None:
                child = TreeNode(values[i])
                setattr(node, side, child)
                queue.append(child)
            i += 1
    return root


def from_tree(root: TreeNode | None) -> list[int | None]:
    out: list[int | None] = []
    queue = deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            out.append(None)
            continue
        out.append(node.val)
        if len(out) > MAX_NODES:
            raise ValueError("the returned tree has a cycle")
        queue.extend((node.left, node.right))
    while out and out[-1] is None:
        out.pop()
    return out


# ---- Graphs: adjacency list where node i + 1 is adjacency[i], as in Clone Graph ---------------------


def to_graph(adjacency: list[list[int]]) -> Node | None:
    if not adjacency:
        return None
    nodes = [Node(i + 1) for i in range(len(adjacency))]
    for node, neighbours in zip(nodes, adjacency):
        node.neighbors = [nodes[j - 1] for j in neighbours]
    return nodes[0]


def from_graph(start: Node | None) -> list[list[int]]:
    if start is None:
        return []
    seen = {start.val: start}
    queue = deque([start])
    while queue:
        for nb in queue.popleft().neighbors:
            if nb.val not in seen:
                seen[nb.val] = nb
                queue.append(nb)
    return [[nb.val for nb in seen[v].neighbors] for v in sorted(seen)]


# ---- Lists with random pointers: [[val, random index or null], ...] -----------------------------------


def to_random_list(pairs: list[list[int | None]]) -> RandomListNode | None:
    nodes = [RandomListNode(val) for val, _ in pairs]
    for i, (_, r) in enumerate(pairs):
        nodes[i].next = nodes[i + 1] if i + 1 < len(nodes) else None
        nodes[i].random = nodes[r] if r is not None else None
    return nodes[0] if nodes else None


def from_random_list(head: RandomListNode | None) -> list[list[int | None]]:
    nodes, index = [], {}
    while head is not None:
        index[id(head)] = len(nodes)
        nodes.append(head)
        if len(nodes) > MAX_NODES:
            raise ValueError("the returned list has a cycle")
        head = head.next
    return [[n.val, index.get(id(n.random)) if n.random is not None else None] for n in nodes]


TO = {"linked_list": to_linked_list, "tree": to_tree, "graph": to_graph, "random_list": to_random_list}
FROM = {"linked_list": from_linked_list, "tree": from_tree, "graph": from_graph, "random_list": from_random_list}
