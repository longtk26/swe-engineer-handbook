---
title: Stacks
track: dsa
section: 05-stack
group: Data structure
roadmap: https://neetcode.io/roadmap
status: draft
last_reviewed:
---

# Stacks

> **TL;DR:** A stack is a list you only touch at one end, the top: push adds an item there, pop removes the most recent one, and both are O(1). Last in, first out makes it the natural way to track things that are still open and must be closed in reverse order: brackets, operands waiting for an operator, function calls. In an interview a stack is just a Python `list` or a TypeScript array, used with `append`/`push` and `pop`.

## Why it matters

Many problems have a "most recent unfinished thing" that decides what happens next. A `)` must close the latest `(` that is still open. An operator works on the two latest numbers. The undo button reverses the latest edit. Keeping those things in a stack gives the right one in O(1), with no searching. The same structure runs every program: the call stack holds the functions that are waiting for a call to return (see [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md)).

## How it works

### Push, pop, peek

A stack has three operations, all at the top:

| Operation | Python `list` | TypeScript array | Cost |
|---|---|---|---|
| Push x | `st.append(x)` | `st.push(x)` | O(1) amortised |
| Pop the top | `st.pop()` | `st.pop()` | O(1) |
| Peek at the top | `st[-1]` | `st[st.length - 1]` or `st.at(-1)` | O(1) |
| Is it empty? | `not st` | `st.length === 0` | O(1) |

The top is the **end** of the array. Adding or removing there moves no other item, so it's O(1); the occasional resize when the array grows is spread over all the pushes ([Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md) explains why that stays O(1) amortised). The front would be the wrong end: `list.pop(0)` and `shift()` move every other item, O(n) each. A linked list also works as a stack, pushing and popping at its head, but an array is simpler and faster in practice.

Popping an empty stack is a bug in both languages, but it fails differently. Python raises `IndexError`. TypeScript's `pop()` quietly returns `undefined`, and the code carries on with a wrong value. Check for empty before you pop or peek.

### Matching brackets

A bracket string is balanced when every closer matches the latest opener that is still open. That "latest still open" is exactly the top of a stack:

1. Read the string left to right.
2. An opener (`(`, `[`, `{`) is pushed: it's waiting for its partner.
3. A closer must match the opener on top. If it does, pop it. If the stack is empty, or the top is a different kind, the string is invalid.
4. At the end, the stack must be empty. Anything left is an opener that never closed.

![Checking ( [ ] { } ) one character at a time: openers are pushed, each closer pops the matching opener on top, and the stack is empty at the end](diagrams/bracket-matching.drawio.svg)

The stack grows with each opener and shrinks with each closer; the string is valid because every closer found its partner on top and nothing was left over.

With only one kind of bracket, a counter is enough: add 1 for `(`, subtract 1 for `)`, never go below 0, end at 0. Several kinds need the stack, because the counts alone can't see order: `([)]` has one of each opener and closer, but the `)` arrives while `[` is on top. The counting rule is also how you **build** balanced strings instead of checking them: add `(` while fewer than n are open, and add `)` only while it closes one of them. Every string built that way is valid, so nothing has to be thrown away.

Storing **indexes** instead of characters tells you where the problem is:

```python
PAIRS = {")": "(", "]": "[", "}": "{"}

def unmatched_index(s: str) -> int:
    """Index of a bracket with no partner, or -1 if every bracket is matched."""
    stack = []                         # indexes of openers still waiting
    for i, c in enumerate(s):
        if c in "([{":
            stack.append(i)
        elif c in PAIRS:
            if not stack or s[stack[-1]] != PAIRS[c]:
                return i               # a closer with nothing to match
            stack.pop()
    return stack[0] if stack else -1   # the oldest opener that never closed

print(unmatched_index("f(a[1]) + {b"))  # 10: the { is never closed
print(unmatched_index("(a]"))           # 2: ] arrives while ( is on top
```

```typescript
const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

function unmatchedIndex(s: string): number {
  const stack: number[] = [];                 // indexes of openers still waiting
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ("([{".includes(c)) stack.push(i);
    else if (c in PAIRS) {
      if (stack.length === 0 || s[stack[stack.length - 1]] !== PAIRS[c]) return i;
      stack.pop();
    }
  }
  return stack.length > 0 ? stack[0] : -1;    // the oldest opener that never closed
}
console.log(unmatchedIndex("f(a[1]) + {b")); // 10
console.log(unmatchedIndex("(a]"));          // 2
```

Each character is pushed and popped at most once: O(n) time, and O(n) space in the worst case (all openers).

### Evaluating expressions

In **postfix** notation (also called reverse Polish notation) each operator comes right after its two operands, so `4 2 5 * + 1 -` means `(4 + 2 * 5) - 1`. No brackets and no precedence rules are needed, because the order of the tokens already says what to do. A stack evaluates it in one pass:

- A number is pushed.
- An operator pops two numbers, applies itself, and pushes the result.
- At the end, the one number left is the answer.

| Token | Stack after it (top on the right) | What happened |
|---|---|---|
| `4` | 4 | push |
| `2` | 4, 2 | push |
| `5` | 4, 2, 5 | push |
| `*` | 4, 10 | pop 5 and 2, push 2 × 5 |
| `+` | 14 | pop 10 and 4, push 4 + 10 |
| `1` | 14, 1 | push |
| `-` | 13 | pop 1 and 14, push 14 − 1 |

Two details decide whether the answer is right:

- **Operand order.** The first pop is the **right** operand. For `-` and `/` that matters: pop `b`, then `a`, and compute `a - b`.
- **Integer division.** Problems usually want division that rounds towards zero, so −7 / 2 is −3. Python's `//` rounds down instead (`-7 // 2` is `-4`); use `int(a / b)`, which is exact for 32-bit values. In TypeScript, use `Math.trunc(a / b)`.

Ordinary infix expressions with brackets, such as `2 * (3 + 4)`, are evaluated with stacks too: one for numbers and one for operators waiting for their right side. The same push-and-pop idea, with more bookkeeping.

### A stack that knows its minimum

A plain stack can't tell you its smallest item without scanning it, O(n). The fix is to store, with each item, the minimum of everything at or below it. Pushing x stores `(x, min(x, minimum below))`; the current minimum is always in the top entry, so reading it is O(1). Popping removes the top entry, and the entry under it already holds the minimum of what's left, so nothing has to be recomputed.

| Operation | Stack after it, as (value, minimum so far) | Minimum |
|---|---|---|
| push 5 | (5, 5) | 5 |
| push 8 | (5, 5), (8, 5) | 5 |
| push 2 | (5, 5), (8, 5), (2, 2) | 2 |
| pop | (5, 5), (8, 5) | 5 |

A variant keeps a second stack that only holds minimums: push x onto it when x is less than **or equal to** its top, and pop it when the popped value equals its top. The "or equal" matters: with `<`, pushing 3 twice and popping once would lose the 3 that's still there. The same trick tracks a maximum, or any value that only depends on the items below.

## In practice

**Simplifying a path.** In a Unix path, `.` means "this folder" and `..` means "go up one". The folders you're currently inside form a stack: a name is pushed, `..` pops.

```python
def simplify_path(path: str) -> str:
    stack = []
    for part in path.split("/"):
        if part == "..":
            if stack:
                stack.pop()          # go up, but never above the root
        elif part and part != ".":
            stack.append(part)       # skip empty parts from "//" and "."
    return "/" + "/".join(stack)

print(simplify_path("/home/./docs/../photos//2024/"))  # /home/photos/2024
```

```typescript
function simplifyPath(path: string): string {
  const stack: string[] = [];
  for (const part of path.split("/")) {
    if (part === "..") stack.pop();                   // pop() on an empty array does nothing here
    else if (part !== "" && part !== ".") stack.push(part);
  }
  return "/" + stack.join("/");
}
console.log(simplifyPath("/home/./docs/../photos//2024/")); // /home/photos/2024
```

The same shape shows up elsewhere:

- **Undo:** each edit is pushed; undo pops the latest one. A second stack of undone edits gives redo.
- **Recursion without recursion:** an explicit stack replaces the call stack, for example in a depth-first search over a deep tree that would overflow Python's recursion limit.
- **Nested structures:** parsing JSON or HTML, or decoding strings such as `3[ab]`, pushes the outer state when a level opens and pops it when the level closes.

## Pitfalls

- **Popping or peeking an empty stack.** In TypeScript it doesn't even fail: `pop()` returns `undefined` and the comparison after it is quietly wrong. Check `length` first.
- **Forgetting the final check.** A string like `((` never fails during the loop. It's invalid only because the stack isn't empty at the end.
- **Swapping the operands.** In postfix evaluation the first value popped is the right operand: `a - b` and `a / b`, not `b - a`.
- **Using `//` for division that should round towards zero.** It gives −4 for −7 / 2 instead of −3. Use `int(a / b)` in Python and `Math.trunc(a / b)` in TypeScript.
- **Keeping only the current minimum in a single variable.** After the minimum is popped, the variable can't know the next one. Store the minimum per entry.

## Self-check

1. Why does matching several kinds of bracket need a stack, when one kind only needs a counter?
2. Evaluating postfix, an operator `-` pops 3, then 10. What does it push?
3. After pushing 4, 1, 1 into a min stack and popping once, what is the minimum, and how does the stack know it in O(1)?
4. Why is the top of the stack the end of the array and not the start?

<details>
<summary>Answers</summary>

1. A counter only knows how many brackets are open, not which kind was opened last. In `([)]` the counts balance, but `)` arrives while `[` is the latest open bracket. The stack keeps the order, so the top is always the bracket that must close next.
2. 7. The first value popped (3) is the right operand, so it computes 10 − 3.
3. 1. Each entry stores the minimum of itself and everything below it: (4, 4), (1, 1), (1, 1). Popping removes the top (1, 1), and the new top (1, 1) still says 1.
4. Pushing and popping at the end of a dynamic array moves no other item, so both are O(1). At the start, every other item has to shift, which is O(n) per operation.

</details>

## Related

- [Monotonic stack](monotonic-stack.md): a stack kept in sorted order to find the next greater or smaller item.
- [Recursion and the call stack](../01-foundations/recursion-and-the-call-stack.md): the stack every program uses for function calls, and when to replace it with your own.
- [Arrays and strings](../02-arrays-and-hashing/arrays-and-strings.md): the dynamic array under a stack, and why appending is O(1) amortised.
- [Python and TypeScript for coding interviews](../01-foundations/python-and-typescript-for-coding-interviews.md): the stack, queue and other built-ins side by side.
- [Binary trees and traversals](../08-trees/binary-trees-and-traversals.md): pre-order and in-order traversal with your own stack instead of recursion.
- [Recursion on trees](../08-trees/recursion-on-trees.md): replacing the call stack with your own stack of (node, state) pairs.
- [Backtracking](../11-backtracking/backtracking.md): the search behind building balanced bracket strings, one choice at a time.
- [BFS and DFS on graphs and grids](../12-graphs/bfs-and-dfs-on-graphs-and-grids.md): an explicit stack in place of recursion for depth-first search.
- [Greedy algorithms](../16-greedy/greedy-algorithms.md): brackets with wildcards, checked by tracking the lowest and highest open count.

## References

- [Using lists as stacks (Python tutorial)](https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks): `append` and `pop` on a list.
- [Time complexity of operations on built-in types (Python docs)](https://docs.python.org/3/builtins/time-complexity.html): why `pop()` is O(1) and `pop(0)` is O(n).
- [Array.prototype.pop() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/pop): removes the last item, and returns `undefined` on an empty array.
- [Numeric types (Python docs)](https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex): `//` rounds towards minus infinity.
- [Math.trunc() (MDN)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/trunc): drops the fractional part, which rounds towards zero.
