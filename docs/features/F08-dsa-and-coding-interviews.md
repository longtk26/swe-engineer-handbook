# F08 DSA and coding interviews

| Status | Related features |
|---|---|
| In progress | [F01 Handbook structure](F01-handbook-structure.md), [F02 Concept page template](F02-concept-template.md), [F03 Review workflow](F03-review-workflow.md), [F06 Handbook website](F06-handbook-website.md), [F07 Interview practice](F07-interview-practice.md), [F09 System design and design interviews](F09-system-design-and-design-interviews.md) |

## In short

Data structures and algorithms (DSA) in three layers. First you **learn** the idea behind each topic from a handbook page. Then you **solve** problems on that topic and run your code against tests on your own machine. Then you **perform**: a mock coding interview where an AI interviewer gives you a problem, you talk through your approach out loud, code it in an editor, run it, and get a scored debrief.

The topics and their order follow the [NeetCode roadmap](https://neetcode.io/roadmap): 18 topics and the 150 problems of the NeetCode 150.

## Why

Coding interviews test three different skills, and each one needs its own practice:

| Skill | What it looks like | Practised with |
|---|---|---|
| Know the patterns | "Sorted input and a pair to find: two pointers." | The DSA track pages |
| Turn an idea into working code | Correct code with the edge cases handled, written in 20 to 25 minutes | The problems and the local runner |
| Think out loud under time pressure | Clarify, propose a brute force, improve it, code while explaining, test, give the complexity | The coding interview mode |

Most people only grind problems, so they can solve a problem alone but freeze when they have to explain it live. Here, each layer feeds the next: an interview problem comes from a topic you have studied, and the debrief points back to the pages and problems to review.

## How it works

### 1. Learn: the DSA track

A new track, `concepts/dsa/`, built like the others ([F01](F01-handbook-structure.md)). Section 01 is added by the owner; sections 02 to 19 follow the NeetCode roadmap in NeetCode's list order:

| # | Section | Problems | Core set |
|---|---|---|---|
| 01 | Foundations (owner's addition) | – | – |
| 02 | Arrays & Hashing | 9 | 8 |
| 03 | Two Pointers | 5 | 3 |
| 04 | Sliding Window | 6 | 4 |
| 05 | Stack | 7 | 2 |
| 06 | Binary Search | 7 | 2 |
| 07 | Linked List | 11 | 6 |
| 08 | Trees | 15 | 11 |
| 09 | Tries | 3 | 3 |
| 10 | Heap / Priority Queue | 7 | 2 |
| 11 | Backtracking | 9 | 2 |
| 12 | Graphs | 13 | 6 |
| 13 | Advanced Graphs | 6 | 2 |
| 14 | 1-D Dynamic Programming | 12 | 10 |
| 15 | 2-D Dynamic Programming | 11 | 2 |
| 16 | Greedy | 8 | 2 |
| 17 | Intervals | 6 | 5 |
| 18 | Math & Geometry | 8 | 3 |
| 19 | Bit Manipulation | 7 | 5 |
| | **Total** | **150** | **78** |

The problem counts come from NeetCode's own problem list (`.problemSiteData.json` in the `neetcode-gh/leetcode` repository, which marks the `neetcode150` and `blind75` problems). The **core set** is the minimum to solve before moving on. It holds every Blind 75 problem in the section; when a section has fewer than two of those, its easiest remaining NeetCode problem tops it up (on a tie, the first in NeetCode's order): Min Stack, Kth Largest Element in a Stream, and Min Cost to Connect All Points. The rest are extra practice.

**Section 01 Foundations** holds what every later section uses:

- Big-O: time and space complexity, and how to work it out from code
- Recursion and the call stack
- Python and TypeScript for coding interviews: the built-ins that save time in each (`dict`, `set`, `deque`, `Counter`, `heapq`, `bisect`; `Map`, `Set`, sorting with a comparator), and what TypeScript lacks (no heap or deque in the standard library)
- Sorting algorithms: merge sort, quicksort, counting sort, and when sorting first makes a problem easy
- Solving a problem out loud: the steps a candidate talks through, and what to say at each one (restate, clarify, examples, brute force, improve, code, test, complexity)

**Pages in sections 02 to 19.** Each section has two kinds of concept page, both written from the concept template ([F02](F02-concept-template.md)):

- **Data structure pages** (hash tables, linked lists, heaps, tries…): how it is laid out in memory, what each operation costs, and when to use it.
- **Pattern pages** (prefix sums, monotonic stack, fast and slow pointers, BFS on a grid, top-down vs bottom-up DP…): the idea, how to spot it from the wording of a problem, a short code template in Python and in TypeScript, and the problems in the section that use it.

For example, section 02 Arrays & Hashing has *Arrays and strings*, *Hash maps and sets*, *Frequency counting and bucket sort* and *Prefix sums and products*. The track README ([concepts/dsa/README.md](../../concepts/dsa/README.md)) lists the 45 planned pages; its **Group** column says whether each one explains a data structure, an algorithm or a pattern.

**Problems table.** Each section README ends with a table of its problems. The website shows it with the section, so the key ideas are there to review:

| # | Problem | Level | Core | Pattern | Key idea | Status |
|---|---|---|---|---|---|---|
| 1 | [Two Sum](https://leetcode.com/problems/two-sum/) | Easy | ● | Hash map | Store each value's index; look up `target - x` before inserting `x` | ⬜ todo |

The **Key idea** column is the one line to remember, so reviewing a section takes minutes. Problem status: ⬜ todo · 🟡 attempted · ✅ solved. The track README's progress line also counts problems: `Problems: 12/150 solved (core 10/78)`.

### 2. Solve: problems you run locally

Every problem gets a folder in `practice/dsa/`, outside `concepts/`, so the website never reads it:

```
practice/dsa/
├── README.md                   commands, the tests.json format, how to add a problem
├── runner.py                   runs one problem, a section, or the review list; standard library only
├── harness.py, harness.ts      run one solution on every case, in a child process
├── adapters.py, adapters.ts    ListNode, TreeNode and the graph nodes, converted to and from JSON
└── 02-arrays-and-hashing/
    └── two-sum/
        ├── problem.md          the problem in our own words, LeetCode link, examples, constraints, your notes
        ├── solution.py         yours, in Python: starts as a stub with the function signature
        ├── solution.ts         yours, in TypeScript: the same, when you solve it in TypeScript
        └── tests.json          test cases: arguments, expected result, how to compare
```

The study loop for one topic:

1. Read the section's pages.
2. Run `make dsa p=two-sum` (Python) or `make dsa p=two-sum lang=ts` (TypeScript). With no solution file yet, it creates the stub. Write your solution.
3. Run the same command again. It runs your code against `tests.json` and shows what your code printed, which cases fail (input, expected, what came back, or the error with its line), and how long each took. A case over a second is flagged as probably the wrong complexity. When every case passes, it marks the problem ✅ solved in the section README, with the date; a failed first run marks it 🟡 attempted.
4. Submit the same code on LeetCode to pass its hidden tests. Do this at least for the core set.
5. Write the problem's key idea in the table, or check the one already there, and add notes in `problem.md` if you made a mistake worth remembering.

Other commands:

- `make dsa-section s=02` runs every solution you've started in a section.
- `make dsa-review` lists the problems you solved longest ago; `make dsa p=<slug> fresh=1` moves your old solution aside and starts again from a blank stub. It runs only when you ask, with no streaks and no reminders.

**Limits.** Each run is a child process with 10 seconds for all cases, 10 seconds of CPU, a memory cap (1 GB for Python, a 512 MB heap for Node) and no network (`unshare -rn`). Cases run in order and each result is saved as it finishes, so when a slow solution is stopped you still see the cases before it.

**Test format.** One `tests.json` serves both languages. It names the function in Python style (`two_sum`); the TypeScript stub uses the camelCase form (`twoSum`). TypeScript runs on Node 22 or later, which runs a `.ts` file directly, so there is no build step (and no type check). `compare` handles problems where several answers are right (`exact`, `unordered`, `nested_unordered`, `float`, or a case's `expected_any`). `adapters` turn plain lists into linked lists, trees or graphs. Design problems (Min Stack, LRU Cache) use a list of calls and expected results, the way LeetCode writes them. Large inputs stay short with `{"$range": [0, 10000]}`. The full reference is in [practice/dsa/README.md](../../practice/dsa/README.md).

```json
{
  "function": "two_sum",
  "compare": "unordered",
  "signature": {"py": "def two_sum(nums: list[int], target: int) -> list[int]", "ts": "function twoSum(nums: number[], target: number): number[]"},
  "cases": [
    {"args": [[3, 8, 12, 5], 13], "expected": [1, 3]},
    {"args": [[5, 5, 2], 10], "expected": [0, 1]},
    {"args": [{"$range": [0, 10000]}, 19997], "expected": [9998, 9999]}
  ]
}
```

**HackerRank and LeetCode.** The handbook only links to problems. It never logs in, scrapes or submits for you; both sites forbid automated access and need your account. HackerRank fits as extra practice when a topic needs more problems than the NeetCode 150 has: add them to the section's table with their link.

### 3. Perform: the coding interview mode

A new mode in the interview app (`make interview`, [F07](F07-interview-practice.md)), next to *Job interview* and *From my handbook*. Its voice, speech-to-text, CLI interviewer, saving and debrief are all reused.

**Set up.** Choose:

- **Problem source:** *A topic I've studied* (an unsolved problem with tests, from a section with at least one solved problem; until anything is solved, from a section whose pages are written), *Unseen* (a problem outside the NeetCode 150 at the same level, closest to a real interview), or *A specific problem* (any of the 150; one without a folder in `practice/dsa/` gets a brief and tests written by the interviewer, like an unseen one).
- **Language:** Python or TypeScript.
- **Level** (easy, medium or hard) and **length** (45 minutes by default).
- **Hints:** allowed (they lower the score, as in a real interview) or off.

**Plan.** The interviewer prepares a private brief. When the problem has a folder in `practice/dsa/`, the brief uses its `problem.md` and `tests.json`. Otherwise the interviewer writes one: the problem in its own words with examples, a function signature, 10 to 15 test cases, a reference solution, the expected complexity, two follow-up variants and a rubric. Before the interview starts, the app runs the reference solution against every test case. If they disagree, it sends the failing cases back and asks for a fixed brief, up to two times, so you are never graded against wrong tests. The page never receives the brief, and the plan page doesn't name the problem: you see it when you start, as in a real interview.

**The interview.** The page has the problem on the left, a code editor in the middle, and the run output and transcript below. A timer shows the phase you are in. The phases follow a real coding interview:

| Phase | Time (of 45 min) | What you do | What the interviewer does |
|---|---|---|---|
| Problem and clarify | 3–5 min | Restate it, ask about input size, edge cases and duplicates | Answers from the brief; leaves some details open on purpose and notes whether you asked |
| Approach | 5–10 min | Give a brute force, then improve it, with complexity | Pushes back ("can you do better than O(n²)?"), then agrees before you code |
| Code | 15–20 min | Write the code while saying what you're doing | Mostly listens; checks in after a long silence or when you're far off track |
| Test | 5 min | Walk through an example by hand, then press **Run** | Asks for an edge case you missed; reads the run results |
| Follow-up | 3–5 min | Answer a variant ("what if the input is a stream?") | Asks one or two variants from the brief |
| Wrap-up | 1–2 min | Ask your own question | Closes the interview |

How it behaves:

- **Talk and code at the same time.** The mic stays on while you type. What you say is transcribed in the background and reaches the interviewer, with your code, the last run and the time used, at each turn:
  - when you press **Send** (`Ctrl`+`Enter`);
  - when you pause for about two seconds, outside the Code and Test phases (you can turn this off);
  - after each **Run**;
  - on a routine look at your screen every three minutes while you code or test, if something changed;
  - after 90 seconds with no speech and no typing, so it can check in;
  - when a phase runs a minute over its time, or the interview runs over.

  Your think-aloud counts towards the communication score even when the interviewer stays quiet.
- **The interviewer can stay silent.** Besides the F07 actions (follow up, clarify, next, end), it can just *listen*, give a *hint*, or move you to the next *phase*. It speaks up on its own only after a long silence, when you're far off track for several minutes, or for a time check, as real interviewers do.
- **Hints come in steps:** a question first ("what does the brute force spend its time on?"), then a nudge towards the data structure, then the approach. Each hint is recorded.
- **Run executes your code locally** through the same `runner.py` (`check`), with a time limit (5 seconds), a memory limit, and no network where the system allows it. **Run examples** (`Ctrl`+`Shift`+`Enter`) checks the problem's examples; **Run my input** runs a JSON list of arguments you type and shows what comes back. The hidden cases run once, on your final code, when the interview ends. The interviewer never runs code; the app does.
- **The editor works like a plain interview pad:** syntax colouring, line numbers and indentation keys (Enter keeps the indent and adds a level after `:` or an opening bracket, Tab and Shift+Tab indent and dedent the selected lines), but no autocomplete and no AI help, as in most real coding interviews. Your code is saved every few seconds, so a reload keeps it.

**Debrief.** You get the F07 verdict scale and, on top:

- A score from 1 to 4 for each of the four skills interviewers usually grade: **communication**, **problem solving**, **coding**, **verification** (testing and complexity), each with what you did and what was missing.
- Time spent per phase compared with the plan, hints used, and how many hidden tests your final code passes.
- A model solution in your language with the reasoning in comments, next to your final code.
- **"Say it like this":** a short script of how a strong candidate would explain this problem, phase by phase. The app can read it aloud, so you hear what a clear explanation sounds like.
- The DSA pages to review, and two or three problems with the same pattern to try next.

**Explain drill.** A short mode for practising the explanation alone, without coding: the *Explain drill* tab, about six minutes a round. You hear a problem, get one minute to think, then two minutes to explain your approach and its complexity out loud. The interviewer asks one or two follow-ups, scores the explanation and reads the "say it like this" version back. Use solved problems to keep them fresh, and unseen ones to practise spotting the pattern.

- **The problem:** *a problem I've solved* (until one is solved, a problem from a section whose pages are written), *unseen* (a new problem outside the NeetCode 150 at the level you pick, never one an earlier drill used), or *a specific problem*. A problem with a folder is read aloud from its `problem.md`, shortened for speech.
- **The timers run in the page.** The app reads the problem itself, the think minute starts when it finishes, and the mic turns on for the two-minute explanation. When the time is up, or you press **Done explaining** (Ctrl+Enter), what you said goes to the interviewer, who is asked nothing before that. The app stops after the second follow-up.
- **The scores:** four areas from 1 to 4: **pattern** (spotted and named, and why it fits), **correctness** (an approach that works, edge cases), **complexity** (time and space, justified) and **clarity** (a structure a listener can follow, within the time). Then strengths, what to improve, each follow-up with what you said and a strong answer, the "say it like this" script with **Hear it**, the pages to review, and problems with the same pattern to drill next.
- **Saved** in `interviews/<yyyy-mm-dd>-drill-<problem>/` (`drill-unseen-<level>` for an unseen problem): `inputs.md`, `transcript.md`, `plan.md` (the brief, written only after the drill), `feedback.md` and `session.json`.

**Saved sessions** go to `interviews/<yyyy-mm-dd>-coding-<problem>/` (`coding-unseen-<level>` for an unseen problem), like F07: `inputs.md` (the setup and the problem), `plan.md` (the brief, written only after the interview so the page never shows it early), `transcript.md` (with the time and phase of each line), `solution.py` or `solution.ts` (your final code), `runs.md`, `feedback.md` and `session.json`. An unseen problem also keeps the `tests.json` the interviewer wrote.

## Rules

- **Your code is yours.** Claude never writes `solution.py` or `solution.ts`. When you ask after an attempt, it adds `reference.py` or `reference.ts` next to it, with the reasoning in comments.
- **Only a passing run marks a problem solved.** The runner sets ✅ when every test passes. Claude never sets it by hand, the same way only the owner approves a page ([F03](F03-review-workflow.md)).
- **Problem text is written new.** `problem.md` restates the problem in our own words and links to LeetCode. Never copy LeetCode's statement, examples or editorial, or NeetCode's solutions. Test cases are written new too.
- **DSA pages follow the handbook's writing rules** ([CLAUDE.md](../../CLAUDE.md)): the NeetCode roadmap sets the order and the problem list; the explanations are written new and link to it under References. Code on the pages is in Python and TypeScript, Python first.
- **No gamification.** No streaks, badges or reminders ([PRODUCT.md](../../PRODUCT.md) section 7). `make dsa-review` runs only when you ask.
- **Code runs only on your machine.** The website shows pages and problem tables and never runs code. The runner and the interview app run your code with limits, as the user who started them, and never deploy.
- **Tests are checked before they're committed.** New test cases pass a reference solution in each language, run with `--solution` from outside the repository; the reference is never committed.
- **The track joins the website when it is indexed.** The API builds its track list from the root README's Tracks table, so the DSA row goes there in the same commit as `concepts/dsa/README.md`.

## Next steps

Each step is one review round.

1. ~~**Index the track**~~ (done 2026-12-10): `concepts/dsa/README.md` with the 19 sections and 45 planned pages; a section README with its problems table for each (150 problems, 78 core); the DSA row in the root README and in [F01](F01-handbook-structure.md); the `dsa` commit scope, layout row and writing rule in `CLAUDE.md`.
2. ~~**Build the runner**~~ (done 2026-12-10): `practice/dsa/` with `runner.py`, the harnesses and adapters for both languages, `make dsa`, `make dsa-section` and `make dsa-review`, and the nine section 02 problem folders, their tests checked against reference solutions in both languages that are kept out of the repository.
3. ~~**Write the pages**~~ (done 2026-12-11), one section per round, with each section's problem folders: 01 Foundations, 02 Arrays & Hashing and 03 Two Pointers drafted 2026-12-10, sections 04–19 on 2026-12-11. All 45 pages are drafts to review, and all 150 problems have tests checked against reference solutions in both languages.
4. ~~**Coding interview mode**~~ (done 2026-12-10): the *Coding interview* tab in `apps/interview` (`coding.py`, `coding_prompts.py`, `dsa.py`, `coding_views.py`): the checked brief, the editor, Run through `runner.py check`, phases and timer, hints, the four-skill debrief with "say it like this".
5. ~~**Explain drill**~~ (done 2026-12-11): the *Explain drill* tab in `apps/interview` (`drill.py`, `drill_prompts.py`, `drill_views.py`): solved, unseen or chosen problems, the think and explain timers in the page, up to two follow-ups, the four-area scores with "say it like this" read aloud.
6. Later: a diagram of the learn, solve and perform loop for this page; running code in the browser (Pyodide for Python) so problems can be tried on the website.

**Decisions** (owner, 2026-12-10):

- **Languages:** Python and TypeScript. Pages show both, Python first; you pick one per problem and per interview.
- **Core set:** Blind 75 plus a top-up to at least two per section (78 problems).
- **Unseen pool:** yes. The coding interview can use problems outside the NeetCode 150, written by the interviewer at plan time.
