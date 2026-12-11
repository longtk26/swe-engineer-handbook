# DSA practice

The problems of the [DSA track](../../concepts/dsa/), one folder each, with tests you run on your own machine in Python or TypeScript ([F08](../../docs/features/F08-dsa-and-coding-interviews.md)). The website never reads this folder.

## Commands

Run them from the repository root.

| Command | What it does |
|---|---|
| `make dsa p=two-sum` | The first time, creates `solution.py` from a stub. After that, runs it against the tests |
| `make dsa p=two-sum lang=ts` | The same in TypeScript, with `solution.ts` |
| `make dsa p=two-sum fresh=1` | Moves your solution to `solution.prev.py` (not committed) and starts again from the stub |
| `make dsa-section s=02` | Runs every solution you've started in section 02 |
| `make dsa-review` | Lists the problems you solved longest ago, to solve again with `fresh=1` |

When every case passes, the problem's row in its section README becomes `✅ solved (date)` and the track README's **Problems** line is counted again. A failed first run sets `🟡 attempted`; a failed run never takes a solved mark away. Then submit the same code on LeetCode for its hidden tests.

`p` is the problem's LeetCode slug: the last part of its link in the section README.

## What you see

```
Two Sum (Python)
  ✓ case 1      0.01 ms
  ✗ case 2  input    [[5, 5, 2], 10]
            expected [0, 1]
            got      [0, 0]
  ✓ case 8   2962.20 ms   slow: probably worse than the expected complexity
  7/8 passed
```

What your code prints shows above the results. Errors point to the line of your solution they came from. The last cases test the largest inputs, so a solution with the wrong complexity is slow or stopped there.

## Limits

Each run is a child process with 10 s for all cases (5 s in a coding interview), 10 s of CPU, 1 GB of memory for Python where the system allows the limit (macOS doesn't, so there it runs without one), a 512 MB heap for Node and, where the system allows user namespaces (`unshare -rn`), no network. TypeScript runs on Node 22 or later, which strips the types and runs the `.ts` file directly: there's no build step, and also no type check.

## Layout

```
practice/dsa/
├── runner.py                 the commands above; also used by the interview app
├── harness.py, harness.ts    run one solution on every case, in the child process
├── adapters.py, adapters.ts  ListNode, TreeNode, Node, RandomListNode and their converters
├── package.json, tsconfig.json   Node runs .ts as ES modules; the editor checks your types
└── <NN-section>/<slug>/
    ├── problem.md            the problem in our own words, LeetCode link, examples, constraints, your notes
    ├── tests.json            the cases
    └── solution.py, solution.ts   yours
```

A solution that needs a node type imports it: `from adapters import ListNode` in Python, `import { ListNode } from "../../adapters.ts";` in TypeScript. The stub already has the import.

## tests.json

One file serves both languages. Names are in Python style (`two_sum`, `get_min`); in TypeScript the same names are camelCase (`twoSum`, `getMin`), and functions and classes are exported.

| Field | Meaning |
|---|---|
| `kind` | `function` (default), `design` (a class driven by a list of calls), or `roundtrip` (`second(first(args))` must give back `expected`) |
| `function` | The function to call, for `function` |
| `class` | The class to build, for `design` |
| `functions` | The two functions, for `roundtrip`, e.g. `["encode", "decode"]` |
| `signature` | `{"py": "def two_sum(nums: list[int], target: int) -> list[int]", "ts": "function twoSum(nums: number[], target: number): number[]"}`, used to write the stub |
| `stub` | `{"py": "...", "ts": "..."}`: the whole stub, when a signature isn't enough (several functions, a class) |
| `adapters` | One per argument: `linked_list`, `tree`, `graph`, `random_list` or `null`, to turn JSON into nodes |
| `result_adapter` | Turns the returned nodes back into JSON |
| `result` | `arg0` when the solution changes its first argument in place instead of returning |
| `compare` | `exact` (default), `unordered` (the order of the top-level list doesn't matter), `nested_unordered` (nor the order inside each inner list), `float` (within 1e-5) |
| `cases` | `{"args": [...], "expected": ...}`, or `"expected_any": [...]` when several answers are right. For `design`: `{"ops": ["MinStack", "push", "get_min"], "args": [[], [3], []], "expected": [null, null, 3]}` |

Large inputs stay short: `{"$range": [start, stop, step]}`, `{"$repeat": [value, count]}` and `{"$concat": [list, ...]}` become plain lists, in `args` and in `expected`.

JSON formats as LeetCode writes them: a tree is its level order with `null` for a missing child (`[4, 2, 7, null, 3]`); a graph is an adjacency list where node `i + 1` is entry `i`; a list with random pointers is `[[val, random index or null], ...]`.

## Adding a problem

Problem folders are added with each section's pages.

1. Name the folder after the problem's LeetCode slug, inside its section folder.
2. Write `problem.md` from an existing one: frontmatter (`title` exactly as in the section README's table, `section`, `level`, `core`, `pattern`, `leetcode`, and `free` for a LeetCode Premium problem), then Problem, Examples, Constraints, Follow-up if any, and an empty Notes section for the owner.
3. Restate the problem in new words, with new examples and new test cases. Never copy LeetCode's statement, examples or editorial.
4. Write 6 to 10 cases: the examples, edge cases (empty, one item, duplicates, negatives, limits), and one or two large cases at the top of the constraints, last.
5. Check the cases with a reference solution in each language kept outside the repository: `python3 -I practice/dsa/runner.py run <slug> --lang py --solution /path/to/ref.py --no-mark`. Never commit a reference solution: `solution.py` and `solution.ts` are only ever the owner's.

When the adapters can't build an input or check an answer (a list with a cycle, a node inside a tree passed as an argument, a copy that must not reuse the original nodes), the `stub` adds a small function marked "Test helper, leave it as it is" that builds the input, calls your function and checks the result; `function` names the helper, and problem.md explains it in a `## Testing` section. Examples: `07-linked-list/linked-list-cycle`, `08-trees/serialize-and-deserialize-binary-tree`, `12-graphs/clone-graph`.

Two limits to keep in mind when writing cases: `$range`, `$repeat` and `$concat` build lists, not strings, and they aren't expanded inside a `design` case's `ops`, so long strings and long call sequences are written out. Python solutions run with Python's default recursion limit of 1,000, so large cases stay shallow enough for a recursive solution, or problem.md says to raise the limit with `sys.setrecursionlimit`.

The coding interview ([F08](../../docs/features/F08-dsa-and-coding-interviews.md)) calls `runner.py check --tests <tests.json> --solution <file> --lang <py|ts> --seconds 5 [--cases 0,1]`. It runs any code against any tests file, a problem's own or one the interviewer wrote for an unseen problem, prints the result as JSON and never changes the READMEs. A case without `expected` is the candidate's own input: the result shows what came back, unjudged.
