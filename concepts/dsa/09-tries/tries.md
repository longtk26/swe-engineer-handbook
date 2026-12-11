---
title: Tries
track: dsa
section: 09-tries
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Tries

> **TL;DR:** A trie (also called a prefix tree, and pronounced "try") stores words letter by letter in a tree. Each node stands for a prefix, each edge adds one letter, and words with the same start share the same path. Adding a word, looking it up, and asking "does any word start with this?" all take O(L) time, where L is the length of the word, no matter how many words are stored. A flag on each node marks where a real word ends, so a prefix like `ca` isn't mistaken for a word.

## Why it matters

A hash set answers "is `card` stored?" quickly, but it can't answer "does any stored word start with `ca`?" without checking every word. A trie answers both by walking down one letter at a time. That makes it the structure behind autocomplete, spell checkers and word games, and the tool for any problem that asks about **prefixes** or checks **many words against the same text at once**. The tell in the wording: "starts with", "prefix", a dictionary of words, a wildcard letter, or a long list of words to find in one grid or string.

## How it works

### One node per prefix

The root is the empty prefix. Each node has a map from a letter to a child node, and a flag that says whether a stored word ends there. To store `car`, `card`, `cat`, `do` and `dog`:

![A trie holding car, card, cat, do and dog: car and cat share the path c, ca; card continues below car; dog continues below do; the nodes where a word ends are marked](diagrams/trie-structure.drawio.svg)

The five words share the nodes for `c`, `ca` and `d`, and `car` and `do` are words that are also prefixes of longer words: that's why the end of a word is a flag on a node, not the same thing as a leaf.

Each node can hold its children in one of two ways:

| Children as | Finding a child | Memory per node | Use when |
|---|---|---|---|
| A map (Python `dict`, TypeScript `Map`) | O(1) on average | Only the children that exist | Almost always: any alphabet, the default in interviews |
| An array of 26 slots | O(1), at index `ord(ch) - ord("a")` | 26 slots, most of them empty | Only lowercase letters and speed matters; children are already in alphabetical order |

### Insert, search and prefix search

All three operations walk from the root, one letter at a time:

1. **Insert:** for each letter, move to the child for that letter, creating it if it's missing. At the end, set the word flag.
2. **Search for a word:** for each letter, move to its child. If a child is missing, the word isn't stored. At the end, the word is stored only if the flag is set.
3. **Prefix search:** the same walk, but at the end the answer is yes without looking at the flag: the node exists, so some word goes through it.

```python
class TrieNode:
    def __init__(self):
        self.children: dict[str, "TrieNode"] = {}
        self.is_word = False              # True if a word ends exactly here


class Trie:
    def __init__(self):
        self.root = TrieNode()            # the empty prefix

    def insert(self, word: str) -> None:
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()   # a new branch starts here
            node = node.children[ch]
        node.is_word = True               # mark where the word ends

    def walk(self, s: str):
        """The node for prefix s, or None if no stored word starts with s."""
        node = self.root
        for ch in s:
            node = node.children.get(ch)
            if node is None:
                return None               # the path breaks off
        return node

    def contains(self, word: str) -> bool:
        node = self.walk(word)
        return node is not None and node.is_word

    def has_prefix(self, prefix: str) -> bool:
        return self.walk(prefix) is not None


t = Trie()
for w in ["car", "card", "cat", "do", "dog"]:
    t.insert(w)
print(t.contains("car"), t.contains("ca"), t.has_prefix("ca"), t.contains("cart"))
# True False True False
```

```typescript
class TrieNode {
  children = new Map<string, TrieNode>();
  isWord = false;                          // true if a word ends exactly here
}

class Trie {
  root = new TrieNode();                   // the empty prefix

  insert(word: string): void {
    let node = this.root;
    for (const ch of word) {
      let next = node.children.get(ch);
      if (next === undefined) {
        next = new TrieNode();             // a new branch starts here
        node.children.set(ch, next);
      }
      node = next;
    }
    node.isWord = true;                    // mark where the word ends
  }

  walk(s: string): TrieNode | null {       // the node for prefix s, or null
    let node = this.root;
    for (const ch of s) {
      const next = node.children.get(ch);
      if (next === undefined) return null; // the path breaks off
      node = next;
    }
    return node;
  }

  contains(word: string): boolean {
    const node = this.walk(word);
    return node !== null && node.isWord;
  }

  hasPrefix(prefix: string): boolean {
    return this.walk(prefix) !== null;
  }
}

const t = new Trie();
for (const w of ["car", "card", "cat", "do", "dog"]) t.insert(w);
console.log(t.contains("car"), t.contains("ca"), t.hasPrefix("ca"), t.contains("cart"));
// true false true false
```

On the trie above, the three questions about `ca` and `cart` go like this:

| Call | Walk | Ends at | Answer |
|---|---|---|---|
| `contains("ca")` | c → a | the node `ca`, flag off | False: `ca` is only a prefix |
| `has_prefix("ca")` | c → a | the node `ca` | True: `car`, `card` and `cat` go through it |
| `contains("cart")` | c → a → r, then no child `t` | nowhere | False: the path breaks off |
| `insert("cart")` | c → a → r, then creates `t` | a new node `cart` | Sets its flag; only one node was added |

### What a trie costs

Let L be the length of the word or prefix, n the number of words, and N the total number of letters in all of them.

| Question | Trie | Hash set of words | Sorted list with binary search |
|---|---|---|---|
| Add a word | O(L) | O(L) on average (hashing reads every letter) | O(L log n) to find the place, O(n) to shift the others |
| Is this word stored? | O(L) | O(L) on average | O(L log n) |
| Does any word start with p? | O(L) | O(n · L): check every word | O(L log n): find the first word ≥ p and check if it starts with p |
| List the k words that start with p | O(L) to reach p, plus the size of the branch below it | O(n · L) | O(L log n + k · L) |
| Memory | Up to N nodes, each with its own map | The N letters | The N letters |

The walk never looks at the other words, so its cost doesn't grow with n. The price is memory: every node is an object with its own map, which can take many times the space of the words themselves. When the words are fixed and only prefix checks are needed, a sorted list with binary search is a lighter choice ([Binary search](../06-binary-search/binary-search.md)).

### Wildcards: try every child

Some searches have a wildcard: a `.` that matches any one letter. A letter still has one child to follow, but a `.` has to try **every** child, and the pattern matches if any of those branches does. That's a depth-first search: recurse on each child and stop at the first branch that succeeds.

![Searching .o. in the trie of car, card, cat, do and dog: the first dot tries c, which has no o child and backs up; it then tries d, follows o to do, and the last dot tries g, reaching the word dog](diagrams/wildcard-search.drawio.svg)

A branch that fails, like `c` here, just returns false, and the search goes on with the next child; branches the pattern never reaches, like everything under `ca`, cost nothing.

```python
def matches(node: TrieNode, pattern: str, i: int = 0) -> bool:
    """Is there a stored word that matches pattern[i:] below node? '.' is any letter."""
    if i == len(pattern):
        return node.is_word
    ch = pattern[i]
    if ch == ".":
        return any(matches(child, pattern, i + 1) for child in node.children.values())
    child = node.children.get(ch)
    return child is not None and matches(child, pattern, i + 1)

print(matches(t.root, ".o."), matches(t.root, "ca."), matches(t.root, ".a"))
# True True False
```

```typescript
function matches(node: TrieNode, pattern: string, i = 0): boolean {
  if (i === pattern.length) return node.isWord;
  const ch = pattern[i];
  if (ch === ".") {
    for (const child of node.children.values()) {
      if (matches(child, pattern, i + 1)) return true;  // stop at the first branch that works
    }
    return false;
  }
  const child = node.children.get(ch);
  return child !== undefined && matches(child, pattern, i + 1);
}
console.log(matches(t.root, ".o."), matches(t.root, "ca."), matches(t.root, ".a"));
// true true false
```

`.a` is false even though `ca` exists: the pattern ends at the node `ca`, and no word ends there. Python's `any` stops at the first true result, like the early `return true` in TypeScript.

A pattern without dots still costs O(L). Each dot can branch into up to 26 children, so a pattern with d dots costs up to O(26^d · L), and a pattern of only dots may visit every node down to depth L. When patterns can have many dots and the words are short, grouping words by length and checking each one can be just as fast; the trie wins when the dots are few.

### Many words in a grid: a trie with backtracking

Finding one word in a grid of letters is a backtracking search: start at a cell with the first letter, step to a neighbour with the next letter, mark cells as used on the way, and unmark them when you back up. Finding **many** words that way repeats the whole search once per word.

A trie lets one search look for all the words at the same time. Put every word in a trie, then walk the grid and the trie together: stepping onto a cell moves from the current trie node to the child for that cell's letter. When there is no such child, no word continues this way, so the path stops right there. That early stop, called **pruning**, is what makes it fast.

![The visit to one cell: if the cell is outside the grid, already used, or its letter isn't a child of the current trie node, stop; otherwise move to that child, record a word if one ends there, mark the cell, visit the four neighbours, and unmark it](diagrams/grid-trie-dfs.drawio.svg)

Every path through the grid is checked against all the words at once, and a path dies the moment its letters stop being the start of any word.

Two details keep the answer right and the search fast:

- **Store the whole word on its end node** instead of a flag, so the search can report it without rebuilding it from the path. Clear it once found: a word that can be traced along two paths would otherwise be reported twice.
- **Cut finished branches** (optional): after visiting a node, if it has no children and no word left, delete it from its parent. Later starts then stop earlier instead of walking into branches with nothing left to find.

```python
class Node:
    def __init__(self):
        self.children: dict[str, "Node"] = {}
        self.word = None                  # the whole word, on the node where it ends


def words_in_grid(grid: list[list[str]], words: list[str]) -> list[str]:
    root = Node()
    for w in words:                       # one trie for all the words
        node = root
        for ch in w:
            node = node.children.setdefault(ch, Node())
        node.word = w
    rows, cols = len(grid), len(grid[0])
    found = []

    def dfs(r: int, c: int, parent: Node) -> None:
        if not (0 <= r < rows and 0 <= c < cols):
            return
        ch = grid[r][c]
        node = parent.children.get(ch)    # None for a used cell ("#") and for dead ends
        if node is None:
            return                        # no word continues this way: prune
        if node.word is not None:
            found.append(node.word)
            node.word = None              # report each word once
        grid[r][c] = "#"                  # this path is using the cell
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            dfs(r + dr, c + dc, node)
        grid[r][c] = ch                   # undo: free the cell for other paths
        if not node.children and node.word is None:
            del parent.children[ch]       # nothing left to find below: cut the branch

    for r in range(rows):
        for c in range(cols):
            dfs(r, c, root)
    return found


grid = [list("ten"), list("oat"), list("pse")]
print(words_in_grid(grid, ["ten", "tent", "tea", "teas", "top", "toe", "net", "eat", "seat"]))
# ['top', 'tea', 'teas', 'ten', 'tent', 'eat', 'net']
```

```typescript
class GridNode {
  children = new Map<string, GridNode>();
  word: string | null = null;              // the whole word, on the node where it ends
}

function wordsInGrid(grid: string[][], words: string[]): string[] {
  const root = new GridNode();
  for (const w of words) {                 // one trie for all the words
    let node = root;
    for (const ch of w) {
      if (!node.children.has(ch)) node.children.set(ch, new GridNode());
      node = node.children.get(ch)!;
    }
    node.word = w;
  }
  const rows = grid.length, cols = grid[0].length;
  const found: string[] = [];

  const dfs = (r: number, c: number, parent: GridNode): void => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const ch = grid[r][c];
    const node = parent.children.get(ch);  // undefined for a used cell ("#") and for dead ends
    if (node === undefined) return;        // no word continues this way: prune
    if (node.word !== null) {
      found.push(node.word);
      node.word = null;                    // report each word once
    }
    grid[r][c] = "#";                      // this path is using the cell
    dfs(r + 1, c, node);
    dfs(r - 1, c, node);
    dfs(r, c + 1, node);
    dfs(r, c - 1, node);
    grid[r][c] = ch;                       // undo: free the cell for other paths
    if (node.children.size === 0 && node.word === null) parent.children.delete(ch); // cut the branch
  };

  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) dfs(r, c, root);
  return found;
}

const grid = ["ten", "oat", "pse"].map((row) => row.split(""));
console.log(wordsInGrid(grid, ["ten", "tent", "tea", "teas", "top", "toe", "net", "eat", "seat"]));
// ["top", "tea", "teas", "ten", "tent", "eat", "net"]
```

In the grid

```
t e n
o a t
p s e
```

`tea`, `teas`, `ten` and `tent` all go through the trie node `te`, so the path t → e is walked once for all four. `toe` fails because `o` has no `e` next to it, and `seat` because the `e` after `s` has no `a` next to it.

**Cost.** Building the trie is O(N). From each of the m · n starting cells, a path can go 4 ways at the first step and at most 3 after that (it can't step back onto itself), and it is never longer than the longest word, L. So the worst case is O(m · n · 4 · 3^(L−1)), and it **doesn't grow with the number of words**; searching for each word on its own would pay that once per word. The extra space is the trie, O(N), plus the recursion, O(L) deep.

## In practice

**Autocomplete.** Listing every word that starts with what the user typed is a walk to the prefix's node, then a depth-first search below it. Visiting the children in alphabetical order gives the words in alphabetical order.

```python
def with_prefix(trie: Trie, prefix: str) -> list[str]:
    """Every stored word that starts with prefix, in alphabetical order."""
    found = []

    def collect(node: TrieNode, path: str) -> None:
        if node.is_word:
            found.append(path)
        for ch in sorted(node.children):
            collect(node.children[ch], path + ch)

    start = trie.walk(prefix)
    if start is not None:
        collect(start, prefix)
    return found

print(with_prefix(t, "ca"))   # ['car', 'card', 'cat']
```

```typescript
function withPrefix(trie: Trie, prefix: string): string[] {
  const found: string[] = [];
  const collect = (node: TrieNode, path: string): void => {
    if (node.isWord) found.push(path);
    for (const ch of [...node.children.keys()].sort()) collect(node.children.get(ch)!, path + ch);
  };
  const start = trie.walk(prefix);
  if (start !== null) collect(start, prefix);
  return found;
}
console.log(withPrefix(t, "ca")); // ["car", "card", "cat"]
```

Small additions to the node answer other common questions:

- **How many words start with p?** Keep a counter on each node and add 1 to every node on the path during insert. The answer is the counter on p's node, O(L).
- **Most popular completions.** Search boxes keep, on each node, the few most searched words below it, so a keystroke is answered by reading one node instead of searching a branch ([Search autocomplete](../../system-design/03-case-studies/search-autocomplete.md)).
- **Delete a word.** Clear its flag, then remove the nodes on its path, from the bottom up, that have no children and no flag.

**Compressed tries.** Long chains of nodes with one child each waste memory. A **radix tree** (or Patricia tree) merges each chain into one edge labelled with a whole string, so a node only exists where paths split or a word ends. URL routers use this shape to match paths such as `/users/:id`; Go's `httprouter`, which the Gin framework builds on, is one. The longest-prefix match that IP routers use to pick a route works on the same idea, with bits instead of letters.

## Pitfalls

- **Treating "the path exists" as "the word exists".** After inserting only `card`, the walk for `car` succeeds, but `car` was never inserted. A word search must check the flag at the end; only a prefix search may skip it.
- **Stopping the wildcard search after the first child.** `return matches(first child)` gives up on `.o.` when `c` fails, although `d` would match. Loop over every child and return false only after all of them failed.
- **Reporting a grid word twice.** The same word can be traced from two starting cells or along two paths. Clear the word on its node once it's found, or collect the answers in a set.
- **Forgetting to unmark a cell.** If the cell isn't given back its letter after the recursive calls, other paths can't use it, and words are missed. Restore it after **all four** neighbours are visited, not before.
- **Recursing down long words in Python.** A trie of 2,000-letter words is 2,000 nodes deep, and Python stops recursion at about 1,000 calls by default (`RecursionError`). Write insert and search as loops; for a recursive walk over very deep tries, use an explicit stack or raise the limit with `sys.setrecursionlimit`.

## Self-check

1. A trie holds only `card`. What do `contains("car")` and `has_prefix("car")` return, and which part of the node decides the difference?
2. You store 10⁵ words and then get 10⁵ questions of the form "does any word start with p?". Compare the cost with a hash set, a sorted list, and a trie.
3. How many nodes, counting the root, does a trie need for `tea`, `ten`, `tent` and `to`?
4. Why can a wildcard pattern like `....` cost much more than `tent`, though both have four characters?
5. Why is one trie of all the words much faster on a grid than searching for each word on its own?

<details>
<summary>Answers</summary>

1. `contains("car")` is false and `has_prefix("car")` is true. The walk reaches the node `car` in both cases; the word flag on that node is off, because only `card` was inserted. The word search reads the flag, the prefix search doesn't.
2. A hash set has to check every word for each question: O(n · L) each, more than 10¹⁰ steps in total, far too slow. A sorted list answers each in O(L log n) with binary search. A trie answers each in O(L), independent of n, but uses the most memory.
3. Seven: the root, plus one node per distinct prefix: `t`, `te`, `tea`, `ten`, `tent`, `to`.
4. `tent` follows one child per letter, four steps. Each `.` tries every child, so `....` can branch at every level and may visit every node down to depth 4: up to 26⁴ paths in a full trie.
5. Separate searches repeat the grid walk once per word. With a trie, one walk follows every word that shares the letters so far, and it stops as soon as no word starts with the path's letters, so its cost doesn't depend on how many words there are.

</details>

## Related

- [Hash maps and sets](../02-arrays-and-hashing/hash-maps-and-sets.md): the map that holds each node's children, and the simpler choice when only exact lookups are needed.
- [Binary search](../06-binary-search/binary-search.md): prefix checks on a sorted list, a lighter alternative when the words don't change.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): the depth-first search behind wildcard matching and the grid walk, and Python's recursion limit.
- [Search autocomplete](../../system-design/03-case-studies/search-autocomplete.md): a trie at scale, with the top suggestions cached at each node.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): the general tree walks a trie search builds on.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): flood fill and other searches on grids, without a trie.

## References

- [Tries, Algorithms, 4th edition (Sedgewick and Wayne)](https://algs4.cs.princeton.edu/52trie/): R-way tries and ternary search tries, with prefix and wildcard matching.
- [trie (NIST Dictionary of Algorithms and Data Structures)](https://xlinux.nist.gov/dads/HTML/trie.html): the definition, where the name comes from, and the original papers.
- [Patricia tree (NIST Dictionary of Algorithms and Data Structures)](https://xlinux.nist.gov/dads/HTML/patriciatree.html): the compressed trie, also known as a radix tree.
- [HttpRouter (GitHub)](https://github.com/julienschmidt/httprouter): a URL router built on a radix tree, the base of Gin's router.
- [bisect (Python docs)](https://docs.python.org/3/library/bisect.html): binary search on a sorted list, for the sorted-list alternative.
- [sys.setrecursionlimit (Python docs)](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit): the recursion limit that deep tries can hit.
- [Map (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): the TypeScript map used for each node's children.
- [NeetCode roadmap](https://neetcode.io/roadmap): the topic order and the problems for this topic.
