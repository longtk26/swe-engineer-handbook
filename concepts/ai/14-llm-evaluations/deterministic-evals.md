---
title: Deterministic evals
track: ai
section: 14-llm-evaluations
group: Evaluation Types
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-07
---

# Deterministic evals

> **TL;DR:** A deterministic eval grades a model's or agent's output with plain code, not with another model: the same output always gets the same score. Checks range from string and regex matches to running hidden tests and inspecting the final state of a database or file system. They are fast, cheap and reproducible, but only work when "correct" can be written down as a rule, and a badly written check either rejects good answers or can be gamed.

## Why it matters

An *eval* is a repeatable test of how well an AI system does a task. You need evals to compare models, catch regressions after a prompt change, and decide whether an agent is ready to ship. When the right answer can be checked by a program (the code compiles and the tests pass, the row is in the database, the JSON matches the schema), a deterministic check is the most trusted grader you can have: it never gets tired, never changes its mind and costs almost nothing to run.

The same checks are used outside testing too. Agent benchmarks score each run with a *verifier*, a program that inspects what the agent left behind. In reinforcement learning on checkable tasks, the verifier's score becomes the *reward* the model is trained on, so a verifier that can be fooled teaches the model to fool it.

## How it works

### What makes a check deterministic

A check is deterministic when its verdict depends only on the output (and the environment the output left behind), not on randomness, the clock, the network or a model's judgement. The model being tested is still random: run it twice and you may get two different answers. Deterministic means the *grading* is repeatable, not the thing being graded.

### Kinds of checks

| Check | What it verifies | Typical use |
|---|---|---|
| Exact match | Output equals the expected answer, usually after normalising case and whitespace | Classification labels, multiple choice, short factual answers |
| Contains / regex | Expected text appears, or a pattern extracts the answer to compare | "Final answer: 42", required keywords, banned phrases |
| Numeric tolerance | Extracted number is within a set margin of the expected value | Maths, measurements, money |
| Structure | Output parses as JSON, matches a schema, has the required fields with the right values | Structured output, tool-call arguments, extraction |
| Execution | Generated code runs and passes tests | Code generation, bug fixing |
| State check | The environment ends up as required: rows in a database, files on disk, an HTTP endpoint that answers correctly | Agents that change things |
| Tool-call check | The agent called (or never called) a given tool, with the right arguments | Safety rules ("never call `delete_user`"), routing |
| Static analysis | Linter, type checker or security scanner passes | Code quality beyond "the tests pass" |
| Budget | Turns, tokens, wall-clock time or cost stay under a limit | Efficiency, runaway loops |

Similarity scores such as ROUGE, BLEU or fuzzy matching are also computed by code, so they are repeatable. They measure word overlap, not correctness, so treat them as rough signals rather than pass/fail checks.

### Anatomy of an agent task

For agents, an eval item is a *task*, not just a question and answer. A task has four parts:

1. **Instruction.** What the agent is asked to do. It must state everything the verifier will check: file paths, function names, output formats, edge cases.
2. **Environment.** A container image with the code, data and tools the agent starts from, with versions pinned.
3. **Reference solution.** A known-good solution (often a script) that proves the task can be solved and that the verifier accepts a correct answer.
4. **Verifier.** Code that runs after the agent stops and turns the final state into a score.

### One graded run

1. Start a fresh, isolated environment from the task's image. Nothing is left over from earlier runs.
2. The agent works inside it until it says it's done, runs out of turns, or hits a time limit.
3. The harness (the program that runs the eval) copies the verifier's hidden tests in *after* the agent has stopped, so the agent can't read or edit them.
4. The verifier runs in that environment and checks the outcome: run tests, query the database, read files, call endpoints.
5. It writes a score: 1 or 0 for pass/fail, or a fraction for partial credit, plus logs that explain why.
6. The harness records the score and keeps the transcript and logs, then throws the environment away.
7. After many tasks and trials, scores are combined into metrics.

### Grade the outcome, not the path

Check what the agent achieved, not the exact steps it took. An agent that says "the flight is booked" while the bookings table is empty has failed, whatever its transcript says. An agent that solved the task in a different order, or with a different tool than you expected, has passed. Path checks belong only where the path itself is the rule, such as "never ran a destructive command".

### Fail-to-pass and pass-to-pass tests

Code tasks taken from real bug fixes often use two groups of tests, an approach popularised by SWE-bench:

| Group | Before the fix | After a correct fix | Proves |
|---|---|---|---|
| Fail-to-pass | Fail | Pass | The issue is actually fixed |
| Pass-to-pass | Pass | Pass | Nothing that worked before was broken |

The task counts as solved only when every test in both groups passes.

### Scoring and metrics

- **Binary or partial credit.** Pass/fail is simplest and hardest to argue with. For tasks with several independent parts, a fraction of checks passed gives a finer signal, but make sure partial credit can't be earned by doing only the easy part.
- **Many trials.** Because the model is random, run each task several times. Report the pass rate with the number of trials behind it.
- **pass@k.** The chance that *at least one* of *k* attempts passes. It goes up as *k* grows. Use it when one success is enough, for example when a person picks the best of several attempts.
- **pass^k.** The chance that *all k* attempts pass. It goes down as *k* grows. Use it when every run must work, such as an agent serving customers.

A worked example. An agent passes a task 75% of the time (p = 0.75). Over three independent attempts:

| Metric | Formula | Result |
|---|---|---|
| pass@3 | 1 − (1 − p)³ = 1 − 0.25³ | ≈ 98% |
| pass^3 | p³ = 0.75³ | ≈ 42% |

The same agent looks almost perfect or unreliable depending on which question you ask. With *n* recorded trials of which *c* passed, pass@k is estimated as 1 − C(n − c, k) / C(n, k), where C is "n choose k".

### Deterministic, model-based or human

| Grader | Strengths | Weaknesses | Use when |
|---|---|---|---|
| Deterministic (code) | Fast, cheap, repeatable, easy to debug | Only works when correctness is a rule; brittle with valid variations | There's a checkable answer or end state |
| Model-based (LLM as judge) | Handles open-ended text, tone, reasoning | Costs money, can be inconsistent or biased, needs its own checking | Quality is a matter of degree |
| Human | Best judgement, catches what rules miss | Slow and expensive | Building the ground truth, checking the other graders |

Most real eval suites mix them: deterministic checks for everything they can cover, a model judge for the rest, and humans to check that both agree with reality.

## In practice

### A backend agent task

Instruction (shortened): *"Write `/app/import.py`. It takes a CSV path and a SQLite database path, and imports the customers into a `customers` table with an `email` column. Skip rows whose email is invalid and don't insert duplicates. Run it on `/app/data/customers.csv` to create `/app/app.db`."*

The verifier checks the end state, then runs the agent's script on data it has never seen, so hard-coding the expected rows doesn't pass:

```python
# tests/test_outputs.py: copied in only after the agent has finished
import sqlite3, subprocess
from pathlib import Path

def emails(db):
    with sqlite3.connect(db) as conn:
        return [r[0] for r in conn.execute("SELECT email FROM customers")]

def test_given_data_imported():
    assert Path("/app/app.db").exists(), "app.db was not created"
    assert sorted(emails("/app/app.db")) == ["ana@example.com", "bo@example.com"]

def test_works_on_hidden_data(tmp_path):
    csv = tmp_path / "hidden.csv"
    csv.write_text("email\nzed@example.com\nnot-an-email\nzed@example.com\n")
    db = tmp_path / "check.db"
    subprocess.run(["python", "/app/import.py", str(csv), str(db)],
                   check=True, timeout=60)
    assert emails(db) == ["zed@example.com"]
```

A small wrapper runs the tests and writes the score where the harness reads it:

```bash
# tests/test.sh
if pytest -q /tests/test_outputs.py; then echo 1 > /logs/reward.txt; else echo 0 > /logs/reward.txt; fi
```

Every name the tests use (`/app/import.py`, the argument order, the table and column) is in the instruction. If it weren't, a correct agent could fail for reasons it had no way to know.

### Checking a task before you trust it

| Check | Why |
|---|---|
| The reference solution passes | Proves the task is solvable and the verifier accepts a correct answer |
| Doing nothing fails | Proves the verifier isn't passing on the starting state |
| Plausible wrong answers fail (hard-coded output, deleted tests, skipped edge case) | Proves the verifier can't be gamed cheaply |
| The verifier gives the same result over many repeats | Catches flaky tests: timing, ordering, randomness, network |
| Two experts reading the instruction would agree on pass/fail | Catches vague instructions |
| An agent's pass rate is neither always 0% nor always 100% | 0% over many trials usually means a broken task; 100% means the task no longer tells models apart |

### Making the verifier repeatable

- Pin every version: base image, packages, test framework.
- Block network access during the run, or mock the services the task needs.
- Seed random generators, and don't depend on the current date or time unless you fix it.
- Sort results before comparing; don't rely on the order of a set, a dictionary or a database query without `ORDER BY`.
- Put a timeout on every command the verifier runs, and treat "the agent's program hung" as a fail.
- Keep infrastructure errors (the container didn't start, the sandbox crashed) separate from fails, so they are retried or excluded instead of counted against the agent.
- Make sure the agent can't write to the tests, the verifier's files or the expected answers, and that nothing in the environment (git history, cached files) leaks them.

### Running many at once

Graders for agents run at scale: thousands of tasks, several trials each, in parallel. Each trial gets its own container with CPU, memory and time limits. Verifiers should be quick and side-effect free, the score and logs should be saved as structured data (task, trial, model, score, reason, duration), and transcripts should be kept so that a surprising result can be read later. Frameworks such as Inspect and the graders in model providers' eval platforms supply this plumbing: built-in match and regex scorers, custom scorers written as functions, and sandboxes the scorer can run commands in.

## Pitfalls

- **Rejecting correct answers.** `"96.12"` fails against `"96.1200"`, `"Paris."` fails against `"Paris"`. Normalise case, whitespace and punctuation, compare numbers as numbers with a tolerance, and parse structured output before comparing fields.
- **Checking the path instead of the result.** Requiring a fixed sequence of tool calls fails agents that found a better route. Check the end state.
- **Checking what the instruction never asked for.** A hidden file name or format makes correct agents fail. Everything the verifier checks must be in the instruction.
- **Verifiers that can be gamed.** Agents will hard-code expected output, edit or delete tests, or print "PASSED" if that scores. Hide the tests until grading, test the program on fresh inputs, and try cheating solutions yourself.
- **State leaking between runs.** Reused containers, shared databases or git history from an earlier trial can hand the agent the answer. Start every trial clean.
- **Blaming the agent for the grader's bugs.** Read failing transcripts. Low scores are often a broken task or an over-strict check, not a weak agent.
- **Trusting overlap metrics as correctness.** A high ROUGE or BLEU score means shared words, not a right answer.

## Self-check

1. Why does a deterministic eval still need several trials per task?
2. An agent's transcript says "Order refunded", but your verifier checks the payments table and finds no refund. Pass or fail, and why is that the right design?
3. A code task's verifier only runs the new tests that check the fix. What can slip through, and what would you add?
4. Your task's pass rate is 0% across 50 runs of a strong model. What do you check first?
5. How would you stop an agent from passing a "write a script that produces this output" task by hard-coding the output?
6. An agent passes 80% of single runs. Roughly what are pass@2 and pass^2, and which matters for an agent that answers customer requests unattended?
7. When would you pick a model-based grader over a deterministic one?
8. Name three things that can make a verifier flaky, and how to fix each.

<details>
<summary>Answers</summary>

1. The grader is repeatable, but the model being graded isn't: the same prompt can give a different answer each time. One run tells you little; a pass rate over several runs tells you how reliable it is.
2. Fail. The verifier checks the outcome, not what the agent claims. Models can say they did something they didn't, so the real state of the system is the only trustworthy evidence.
3. The fix might break existing behaviour. Add pass-to-pass tests, the existing tests that passed before and must still pass, alongside the fail-to-pass tests for the fix.
4. The task, not the model. Run the reference solution to confirm it passes; read a few transcripts to see where agents fail; check whether the instruction states everything the verifier checks and whether the environment works (packages installed, no network the task needs).
5. Have the verifier run the agent's script on new, hidden input generated at grading time and check that output. Keep the tests out of the environment until the agent has stopped, and make the expected answers unreadable to it.
6. pass@2 = 1 − 0.2² = 0.96, pass^2 = 0.8² = 0.64. For an unattended customer-facing agent, pass^k matters: every run must work, and nobody is there to retry.
7. When correctness is a matter of judgement that a rule can't capture: tone, helpfulness, the quality of an explanation, whether a summary is faithful. Even then, keep deterministic checks for the parts that are rules (format, required fields, banned content).
8. Any three of: network calls (block or mock them); unpinned versions (pin the image and packages); randomness or the clock (seed it, fix the time); unordered results (sort before comparing); tests without timeouts (add them); state shared between runs (fresh environment per trial).

</details>

## Related

- [Training and inference](../01-how-llms-work/training-and-inference.md): reinforcement learning on checkable tasks uses a verifier's score as the reward.
- [Fine-tuning](../01-how-llms-work/fine-tuning.md): reinforcement fine-tuning needs an automatic grader, and every fine-tune needs an evaluation set.
- [Context compaction](../03-context-engineering/context-compaction.md): keeping long agent sessions within budget while preserving protocol invariants and task constraints that evals verify.
- [Building an agent by hand](../10-ai-agents/building-an-agent-by-hand.md): the agent loop and harness whose runs and final state deterministic evals grade.
- [Multi-agent systems](../10-ai-agents/multi-agent-systems.md): grading final merged outcomes, verifying parallel changes and enforcing budgets across coordinated agents.
- [Prompt injection](../12-ai-safety-and-ethics/prompt-injection.md): measuring attack success rate and deterministic sandbox/policy boundaries against injected tool outputs and files.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): combining pass rate with token spend and latency to measure cost per solved task.
- Model-based evals (section 14, not written yet): grading with an LLM when no rule can decide.
- Human evals (section 14, not written yet): people as the ground truth for the other graders.
- Evaluation metrics (section 14, not written yet): accuracy, precision, recall and other ways to sum up scores.
- Regression testing for LLM apps (section 15, not written yet): running evals on every change.

## References

- [Demystifying evals for AI agents (Anthropic)](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents): code-based graders, outcome vs transcript grading, pass@k and pass^k, isolation and broken tasks.
- [Define success criteria and build evaluations (Claude docs)](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests): code-graded, human and LLM-graded evals, with exact-match examples.
- [Graders (OpenAI docs)](https://developers.openai.com/api/docs/guides/graders): string check, text similarity and Python graders, and the Python grader's sandbox limits.
- [Scorers (Inspect)](https://inspect.aisi.org.uk/scorers.html): built-in `match`, `includes`, `pattern`, `exact` and `f1` scorers.
- [Custom scorers (Inspect)](https://inspect.aisi.org.uk/custom-scorers.html): writing a scorer as a function that returns a `Score`.
- [Sandboxing (Inspect)](https://inspect.aisi.org.uk/sandboxing.html): running commands in an isolated sandbox, including from scorers, with timeouts.
- [SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770): the benchmark that grades patches with fail-to-pass and pass-to-pass tests.
- [SWE-bench evaluation guide](https://www.swebench.com/SWE-bench/guides/evaluation/): how the harness applies patches and runs tests in Docker.
- [Evaluating Large Language Models Trained on Code](https://arxiv.org/abs/2107.03374): the HumanEval paper, which grades generated code by running tests and reports pass@k.
