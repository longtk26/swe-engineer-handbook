// Node types for linked-list, tree and graph problems, and converters between them and plain JSON.
// Solutions import the types they need, e.g. `import { ListNode } from "../../adapters.ts";`.
// The harness converts test arguments into these types, and results back to JSON afterwards.
// Node runs this file by stripping the types, so it uses only erasable TypeScript (no enums,
// no parameter properties).

const MAX_NODES = 100_000; // a longer list or tree means a cycle the solution created by mistake

/** Large inputs are written compactly in tests.json: {"$range": [start, stop, step]},
 * {"$repeat": [value, count]} and {"$concat": [list, ...]} become plain arrays. */
export function expand(x: any): any {
  if (Array.isArray(x)) return x.map(expand);
  if (x && typeof x === "object" && Object.keys(x).length === 1) {
    const [key, v] = Object.entries(x)[0] as [string, any];
    if (key === "$range") {
      const [start, stop, step = 1] = v as number[];
      const out: number[] = [];
      for (let i = start; step > 0 ? i < stop : i > stop; i += step) out.push(i);
      return out;
    }
    if (key === "$repeat") return Array.from({ length: v[1] }, () => expand(v[0]));
    if (key === "$concat") return (v as any[]).flatMap((part) => expand(part));
  }
  return x;
}

export class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val = 0, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

export class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/** A graph node with a list of neighbours (Clone Graph). */
export class Node {
  val: number;
  neighbors: Node[];
  constructor(val = 0, neighbors: Node[] = []) {
    this.val = val;
    this.neighbors = neighbors;
  }
}

/** A linked-list node with an extra pointer to any node or null (Copy List With Random Pointer). */
export class RandomListNode {
  val: number;
  next: RandomListNode | null;
  random: RandomListNode | null;
  constructor(val = 0, next: RandomListNode | null = null, random: RandomListNode | null = null) {
    this.val = val;
    this.next = next;
    this.random = random;
  }
}

// ---- Linked lists: [1, 2, 3] <-> 1 -> 2 -> 3 ----------------------------------------------------

export function toLinkedList(values: number[]): ListNode | null {
  const dummy = new ListNode();
  let tail = dummy;
  for (const v of values) {
    tail.next = new ListNode(v);
    tail = tail.next;
  }
  return dummy.next;
}

export function fromLinkedList(head: ListNode | null): number[] {
  const out: number[] = [];
  while (head) {
    out.push(head.val);
    if (out.length > MAX_NODES) throw new Error("the returned list has a cycle");
    head = head.next;
  }
  return out;
}

// ---- Binary trees: level order with null for a missing child, as LeetCode writes them ------------

export function toTree(values: (number | null)[]): TreeNode | null {
  if (values.length === 0 || values[0] === null) return null;
  const root = new TreeNode(values[0]);
  const queue: TreeNode[] = [root];
  let head = 0;
  let i = 1;
  while (head < queue.length && i < values.length) {
    const node = queue[head++];
    for (const side of ["left", "right"] as const) {
      const v = i < values.length ? values[i] : null;
      if (v !== null && v !== undefined) {
        node[side] = new TreeNode(v);
        queue.push(node[side]!);
      }
      i++;
    }
  }
  return root;
}

export function fromTree(root: TreeNode | null): (number | null)[] {
  const out: (number | null)[] = [];
  const queue: (TreeNode | null)[] = [root];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    if (!node) {
      out.push(null);
      continue;
    }
    out.push(node.val);
    if (out.length > MAX_NODES) throw new Error("the returned tree has a cycle");
    queue.push(node.left, node.right);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

// ---- Graphs: adjacency list where node i + 1 is adjacency[i], as in Clone Graph -----------------

export function toGraph(adjacency: number[][]): Node | null {
  if (adjacency.length === 0) return null;
  const nodes = adjacency.map((_, i) => new Node(i + 1));
  adjacency.forEach((neighbours, i) => {
    nodes[i].neighbors = neighbours.map((j) => nodes[j - 1]);
  });
  return nodes[0];
}

export function fromGraph(start: Node | null): number[][] {
  if (!start) return [];
  const seen = new Map<number, Node>([[start.val, start]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    for (const nb of queue[head].neighbors) {
      if (!seen.has(nb.val)) {
        seen.set(nb.val, nb);
        queue.push(nb);
      }
    }
  }
  return [...seen.keys()].sort((a, b) => a - b).map((v) => seen.get(v)!.neighbors.map((nb) => nb.val));
}

// ---- Lists with random pointers: [[val, random index or null], ...] -----------------------------

export function toRandomList(pairs: [number, number | null][]): RandomListNode | null {
  const nodes = pairs.map(([val]) => new RandomListNode(val));
  pairs.forEach(([, r], i) => {
    nodes[i].next = nodes[i + 1] ?? null;
    nodes[i].random = r === null ? null : nodes[r];
  });
  return nodes[0] ?? null;
}

export function fromRandomList(head: RandomListNode | null): [number, number | null][] {
  const nodes: RandomListNode[] = [];
  const index = new Map<RandomListNode, number>();
  while (head) {
    index.set(head, nodes.length);
    nodes.push(head);
    if (nodes.length > MAX_NODES) throw new Error("the returned list has a cycle");
    head = head.next;
  }
  return nodes.map((n) => [n.val, n.random ? (index.get(n.random) ?? null) : null]);
}

export const TO: Record<string, (v: any) => unknown> = {
  linked_list: toLinkedList,
  tree: toTree,
  graph: toGraph,
  random_list: toRandomList,
};

export const FROM: Record<string, (v: any) => unknown> = {
  linked_list: fromLinkedList,
  tree: fromTree,
  graph: fromGraph,
  random_list: fromRandomList,
};
