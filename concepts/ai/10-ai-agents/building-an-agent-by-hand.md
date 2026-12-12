---
title: Building an agent by hand
track: ai
section: 10-ai-agents
group: Building AI Agents
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Building an agent by hand

> **TL;DR:** An AI agent is a `while` loop around a stateless model API: assemble context, call the model, run tools, append results and repeat until the stop signal or a hard cap. Writing this loop—the *harness*—by hand gives you direct control over caching, tool dispatch, sandboxing, compaction and error recovery.

## The problem

Suppose you want a coding agent to fix a failing test in a 200-file repo. You write a 20-line loop that calls a model API, runs each shell command it requests and appends the output.

By turn 4, `pytest` dumps 80,000 tokens and overflows the [context window](../01-how-llms-work/context-window.md). Next run, a bad path crashes the process, a live timestamp in the system prompt busts the prompt cache across 25 turns, and a stuck edit loops with no cap until it burns your budget.

![Four ways a naive 20-line agent loop breaks in real runs](diagrams/naive-loop-breaks.drawio.svg)

**In short:** a bare loop handles one happy prompt, then fails on giant logs, ordinary tool errors, cache misses and infinite retries.

*How do you build an agent loop by hand that stays fast, cheap, safe and reliable across dozens of turns?*

## How it works

![The hand-built agent loop, step by step: assemble request, call model, inspect stop_reason, run tools, append results, exit on end_turn or a cap](diagrams/agent-loop.gif)

**In short:** the model only decides; your harness owns state, permissions, tool execution and stopping, branching strictly on the API's stop signal.

1. **Assemble request:** combine the static prefix (system prompt, sorted tool schemas, repo rules) with append-only history.
2. **Call stateless model API:** send the request, streaming tokens and tool arguments live.
3. **Inspect `stop_reason`:** branch on the API signal (`"tool_use"`, `"end_turn"`, `"max_tokens"` in Claude's Messages API; `function_call` items in OpenAI's Responses API)—never parse prose.
4. **Validate, approve and run tools:** on `"tool_use"`, validate arguments, enforce permissions and sandbox boundaries, then execute.
5. **Cap output and append `tool_result`:** truncate huge outputs, pair results by `tool_use_id` (or `call_id`), append and loop back for the next turn.
6. **Exit the loop:** return the final answer on `end_turn`, or stop cleanly and report state when a budget or loop cap hits.

### Designing and dispatching tools

The model only sees each tool's name, description, JSON Schema and returned text, so sloppy contracts cause wrong calls, races and wasted tokens.

- **Small, orthogonal toolset:** read file (line ranges), targeted edit, `glob`, `grep` and a sandboxed shell beat 1-to-1 endpoint wrappers that bloat schemas and hurt selection.
- **Actionable errors:** return `"old_string not found in src/auth.py; re-read lines 40-80"` instead of `"edit failed"` or a stack trace so the model self-corrects.
- **Bounded outputs:** truncate long logs (keeping head and tail lines) and save full logs to a temp file when needed.
- **Parallel reads, serial writes:** run read-only calls concurrently for speed; serialise edits and shell commands to avoid races and keep approvals clear.

### Prompt caching and context limits

Because the API is stateless, every turn resends the entire conversation—25 turns pay for the same prefix 25 times ($O(N^2)$ input tokens) until the window fills up.

![Request layout: frozen cached prefix on the left, append-only turns compacted at ~75% on the right](diagrams/prompt-prefix-layout.drawio.svg)

**In short:** freeze the request's prefix so the prompt cache hits every turn, and only rewrite older turns at deliberate compaction points.

- **Freeze the static prefix:** put system rules, sorted tool schemas and repo rules first; never add live timestamps or mutate tools mid-session (send runtime updates later).
- **Truncate every turn:** cap each tool output before appending so one noisy log never crowds out the session.
- **Compact on turn boundaries:** around 70–80% of the window, stub old outputs or summarise turns via [context compaction](../03-context-engineering/context-compaction.md)—never split `tool_use` from `tool_result` (APIs reject orphans with `400`).
- **Hand off across sessions:** for work beyond one window, write a checklist, progress file and git commits so a fresh session verifies the baseline and continues.

### Permissions, sandboxing and error recovery

System-prompt rules like "never read `.env`" fail against [prompt injection](../12-ai-safety-and-ethics/prompt-injection.md) in repo files, and mixing API outages with tool bugs crashes runs or confuses the model.

Enforce boundaries in code: check `realpath` inside the repo root, run commands in a sandbox (`bubblewrap`, Seatbelt), and split tools into read-only (auto-allow), mutating (sandbox/approval) and destructive/network (confirm/block). Route failures by class:

| Failure class | Examples | Harness action |
|---|---|---|
| Provider / transport | `429`, `5xx`, stream drop | Retry with backoff + jitter; hide from model |
| Tool execution | Missing file, bad args, non-zero exit, denied | Return as `tool_result` (`is_error: true`) |
| Loop / model | `max_tokens` cut-off, 3+ identical failures, budget hit | Hash `(tool, args, error)`; steer once or halt |

### Hand-rolled harness vs framework

Frameworks speed up prototypes, but hide the prompts, tool order and cache boundaries you need when an agent misbehaves.

| Factor | Hand-rolled harness | Agent framework / SDK |
|---|---|---|
| Prompt & cache control | Full: you own every byte | Partial: wrappers may inject or reorder |
| Debugging | Plain code and stack traces | Trace through framework callbacks |
| Sandbox & approvals | Wired directly to your app | Often fights framework hooks |
| Setup speed | More boilerplate upfront | Fast start with built-in loops |

When reliability and latency *are* the product—as in coding agents—teams usually own the harness directly over the provider SDK.

## In practice

Core loop using the Anthropic Python SDK (OpenAI's Responses API pairs `function_call` and `function_call_output` by `call_id`). `run_tool` validates args, checks `approve`, truncates output and returns a `tool_result` dict with `is_error`.

```python
for _ in range(MAX_TURNS):
    resp = client.messages.create(
        model="claude-sonnet-4-5", max_tokens=4096,
        system=system, tools=tools, messages=messages,
    )
    messages.append({"role": "assistant", "content": resp.content})
    if resp.stop_reason == "end_turn":
        return "".join(b.text for b in resp.content if b.type == "text")
    if resp.stop_reason != "tool_use":
        raise RuntimeError(f"Unexpected stop_reason: {resp.stop_reason}")
    results = [run_tool(b, handlers, approve) for b in resp.content if b.type == "tool_use"]
    messages.append({"role": "user", "content": results})
raise RuntimeError(f"Reached MAX_TURNS ({MAX_TURNS})")
```

Three production defaults prevent common surprises:

- **Non-interactive shell:** enforce command timeouts, kill the process group on timeout, and pass `CI=true` and `GIT_TERMINAL_PROMPT=0` so tools never hang on stdin.
- **Verification on `end_turn`:** run a fast linter or test hook before accepting completion after edits.
- **Append-only JSONL transcript:** log messages, tool durations and tokens for resume and [deterministic evals](../14-llm-evaluations/deterministic-evals.md).

## Pitfalls

- **Stopping on text instead of `stop_reason`:** models emit prose alongside `tool_use`, and `max_tokens` can cut tool JSON mid-call.
- **Orphaning `tool_use` / `tool_result` pairs:** dropping the oldest *N* messages triggers `400` errors; trim on turn boundaries.
- **Busting the prompt cache:** live timestamps or mutating tools mid-session force full-price re-reads.
- **Crashing on tool errors or enforcing security in prompts:** return tool failures as `tool_result` errors; enforce paths, approvals and sandboxing in code.

## Self-check

1. Walk through one turn of a hand-built loop: what continues it, and what stops it?
2. Why do multi-turn input costs grow as $O(N^2)$ without prompt caching, and what breaks the cache?
3. When should a harness return an error to the model, retry it silently, or stop the run?
4. How do you handle an 80,000-token log, a near-full window, a multi-window task, and three `read_file` calls plus one `edit_file` call?

<details>
<summary>Answers</summary>

1. Assemble the static prefix plus history, call the model and check `stop_reason`. On `"tool_use"`, append the assistant message, validate/approve/run tools, cap outputs, append matching `tool_result` blocks by ID and repeat. Stop on `"end_turn"`, budget caps, cancellation or unrecoverable errors.
2. Stateless APIs resend the growing history each turn (`1 + 2 + … + N`). Prompt caching reuses the unchanged prefix, but live timestamps, reordered schemas or mid-session tool edits invalidate it.
3. Return tool failures (missing file, bad args, non-zero exit) as `tool_result` (`is_error: true`). Retry transient provider faults (`429`, `5xx`, dropped streams) with backoff in code. Halt on caps, cancellation or auth/protocol errors.
4. Truncate the 80,000-token log (head + tail) before appending; compact at 70–80% on complete turn boundaries so pairs stay intact; persist a checklist, progress file and git commits for multi-window work; run `read_file` concurrently and serialise `edit_file`.

</details>

## Related

- [Common terminology](../01-how-llms-work/common-terminology.md): agents, harness and context engineering.
- [Context and the context window](../01-how-llms-work/context-window.md): why turns resend history and degrade.
- [Deterministic evals](../14-llm-evaluations/deterministic-evals.md): grading agent runs with code.
- Function calling (section 02, not written yet): structured JSON tool requests.
- Prompt caching (section 02, not written yet): prefix caching for cost and latency.
- [Context compaction](../03-context-engineering/context-compaction.md): summarising and pruning long histories.
- What is an AI agent (section 10, not written yet): workflows vs agents.
- [Multi-agent systems](multi-agent-systems.md): delegating across loops with isolation and budgets.
- Agent SDKs compared (section 10, not written yet): managed SDKs vs hand-rolled loops.
- [What is MCP](../11-model-context-protocol/what-is-mcp.md): connecting harnesses to tool servers.
- [Prompt injection](../12-ai-safety-and-ethics/prompt-injection.md): why untrusted tool outputs need harness enforcement.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): TTFT, token buckets, cache hits and budgets.

## References

- [Building effective agents (Anthropic)](https://www.anthropic.com/engineering/building-effective-agents): workflows vs agents and direct API loops.
- [Unrolling the Codex agent loop (OpenAI)](https://openai.com/index/unrolling-the-codex-agent-loop/): layered prompts, stateless Responses loop, caching and compaction.
- [Effective harnesses for long-running agents (Anthropic)](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents): cross-window handoffs with progress logs and git checkpoints.
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): output caps, compaction and structured notes.
- [Writing effective tools for agents (Anthropic)](https://www.anthropic.com/engineering/writing-tools-for-agents): task-shaped tools, schemas and actionable errors.
- [Tool use with Claude (Claude docs)](https://platform.claude.com/docs/en/agents-and-tools/tool-use): `stop_reason: "tool_use"`, `tool_result` pairing and loops.
- [Function calling (OpenAI docs)](https://developers.openai.com/api/docs/guides/function-calling): Responses API schemas and tool execution.
