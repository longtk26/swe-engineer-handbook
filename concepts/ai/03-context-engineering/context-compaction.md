---
title: Context compaction
track: ai
section: 03-context-engineering
group: Context Eng. Techniques
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Context compaction

> **TL;DR:** Context compaction shrinks a growing agent session so it stays inside the model's context window without losing the state needed to finish the job. Harnesses layer three steps, cheapest first: cap tool outputs, mask stale tool results, then summarise older turns. They compact in rare batches, not every turn, to protect prompt caching.

## The problem

A coding agent debugs a failing test. Over 30 turns it reads files, greps the repo and runs the test suite, and every turn resends the whole history. By turn 30 the request is about 150k tokens, and 140k of them are old file contents and build logs.

The window is nearly full, and the model is already getting worse: it misses details in the middle of a long history (*lost in the middle*) and loses accuracy as input grows (*context rot*). Cost and latency grow with every resend.

The obvious fix, dropping the oldest messages each turn, breaks three things:

![A 150k-token request with a naive drop-oldest fix and the three things it breaks](diagrams/compaction-problem.drawio.svg)

**In short:** the oldest messages hold the goal, and the bulk in the middle is mostly stale output. A blind cut loses the first and still leaves the second.

- **The task is lost.** Turn 1 holds the goal and hard constraints.
- **The cache is lost.** The start of the request changes every turn, so prompt caching (reusing the computed start of a request) never hits.
- **The request is invalid.** A cut can separate a `tool_use` from its `tool_result`, and the API answers `400`.

*How do we shrink the history without losing what the agent still needs, and without paying for it on every turn?*

## How it works

![Compaction flow, step by step: cap tool output, append, check the high-water mark, mask old results, summarise if still too big, keep the transcript](diagrams/compaction-flow.gif)

**In short:** history is append-only until it crosses a high-water mark. Then one batch pass shrinks it, cheap steps first, and the model sees only the shrunken working view.

1. **Cap** each tool output as it arrives.
2. **Append** it to the history. Below the high-water mark (say 80% of the budget), call the model as is.
3. **Mask** old tool results with short stubs. If usage drops under the low-water mark (say 40%), stop.
4. **Summarise** the older turns if still too big, and send `system + summary + recent turns`.
5. **Keep** the full transcript on disk, append-only. Compaction only changes the view sent to the API.

### Cap tool output on entry

*Problem: one `npm test` log can add 30k tokens in a single turn.*

Truncate big outputs, often keeping the head and tail, and save the full text to a temp file the agent can search. The cost is that the model must re-read the file if it needs the omitted middle.

### Compact in batches, not every turn

*Problem: prompt caching reuses the computed start of a request, so any edit to old messages invalidates the cache from that point on.*

- **Append-only between compactions.** Turns hit the cache and stay cheap.
- **High-water / low-water.** Compact at about 80%, shrink to about 40%. You pay one cache miss and get a long cheap runway.
- **Stable prefix.** Keep the system prompt and a fixed tool order at the very top so they stay cached even across a compaction.

A drop-oldest window or per-turn rewrites change the prefix on every request. That can cost more than leaving the history alone.

### Mask old tool results first

*Problem: most of the bulk is old tool output, and summarising it costs a model call.*

Replace bulky old `tool_result` bodies with a stub such as `[Cleared: read_file src/db.py, 4,200 chars]`. Keep the tool calls, the recent turns and the conversation flow. It needs no model call and is deterministic, but it does not shrink long prose turns.

### Summarise what is still too big

*Problem: after masking, the assistant's own long turns and the history of decisions still fill the window.*

Send the older span, including any earlier summary, to a model with a fixed schema. A vague "summarise this" drops exactly the details the next turn needs, so the schema is built for recall:

| Keep | Drop or stub |
|---|---|
| Original request and hard constraints | Full text of files that were edited since |
| Exact file paths, symbols, commands, files modified | Directory listings and greps once paths are known |
| Decisions and **rejected dead ends** | Passing test runs and old compiler logs |
| Current test status, verbatim key errors | Stack traces of bugs already fixed |
| Open questions and the next step | Old thinking traces, filler |

*Negative knowledge* (what failed and why) matters most. Without it, a compacted agent retries a fix it ruled out ten turns ago.

### Cut on turn boundaries

*Problem: slicing by message count (`messages[-20:]`) can orphan half of a tool call.*

The API rejects the request unless these hold, so every compaction function must enforce them:

- **Pairing.** Each `tool_use` is followed by its `tool_result` with the same ID, and the reverse.
- **Parallel calls.** If one turn made four calls, keep all four calls and all four results, or none.
- **Provider block rules.** Respect role alternation, non-empty content and signed thinking blocks that can't be edited.

### Tasks that outlive one window

*Problem: every summary is lossy, and summarising summaries loses more each time (the "telephone game").*

After three or four rounds, subtle requirements vanish. Pin the original goal and keep durable state outside the chat: a progress file, a checklist, git commits. Then start a fresh session that reads them, or send noisy exploration to a sub-agent that returns a short answer ([multi-agent systems](../10-ai-agents/multi-agent-systems.md)).

### Harness-owned or provider-managed

| | Harness-owned | Provider-managed |
|---|---|---|
| Example | Your own masking and summary call | OpenAI `/responses/compact`, Claude server-side compaction and context editing |
| Control | Full: schema, pinned state, cut points | Thresholds and rules only |
| Inspectable | Plain text you can log and grade | Opaque, encrypted items |
| Portable | Any model | One provider's API |
| Effort | You build and tune it | Little client code |

Many harnesses keep client-side control of output caps and cross-session state, even when they use a provider endpoint for the summary.

## In practice

The core of a two-stage manager. It does nothing until the high-water mark, tries masking first, and summarises only if needed. `group_into_turns` and `mask_old_tool_results` are small helpers that keep tool pairs together and swap big results for stubs.

```python
HIGH, LOW, KEEP_RECENT = 120_000, 60_000, 6

def manage_context(messages, count_tokens, summarise):
    if count_tokens(messages) < HIGH:
        return messages                      # append-only: cache stays warm

    turns = group_into_turns(messages)       # tool_use + tool_result stay together
    if len(turns) <= KEEP_RECENT + 1:
        return messages

    masked = mask_old_tool_results(turns, KEEP_RECENT)  # stage 1: no model call
    flat = [m for t in masked for m in t]
    if count_tokens(flat) <= LOW:
        return flat

    older = [m for t in turns[1:-KEEP_RECENT] for m in t]   # stage 2: summarise
    summary = {"role": "user",
               "content": "[Compacted summary]\n" + summarise(COMPACT_PROMPT, older)}
    return turns[0] + [summary] + [m for t in turns[-KEEP_RECENT:] for m in t]
```

- **Trigger early.** At 99% full, the summary call itself has no room and fails.
- **User controls.** Coding CLIs offer `/compact` (with a focus hint) and `/clear` for a clean window.
- **Circuit breaker.** If the compacted view is still over the mark, cap the summary and trim harder instead of compacting every turn.

## Pitfalls

- **Trusting the summary over the disk.** After compaction the model may assume a file looks as an old summary described it. Re-read files before editing.
- **Overwriting the raw log.** Without the original transcript you can't debug, resume after a crash or replay for evals.
- **Shipping a prompt change untested.** Run multi-turn tasks that force a compaction, and check valid message pairs, tokens under budget, cache hit rate, and that turn-1 constraints still hold at the end.

## Self-check

1. Why does dropping the oldest message every turn perform badly in a coding agent? Give two reasons.
2. How does observation masking differ from summarisation, and why run masking first?
3. Explain high-water / low-water thresholds and how they relate to prompt caching.
4. After a compaction at turn 25, the agent breaks a turn-1 requirement and retries a fix it ruled out at turn 9. What went wrong, and how do you fix it?
5. What must a compaction function preserve so the API doesn't return `400`?
6. A refactor triggers four compactions and the agent drifts. Why, and what is the alternative?

<details>
<summary>Answers</summary>

1. The prefix changes on every request, so prompt caching never hits and cost and latency rise. It also evicts the turn-1 constraints that govern the whole task, and a cut by message count can orphan a `tool_result`.
2. Masking swaps bulky old tool outputs for stubs: deterministic, no model call, structure intact. Summarisation uses a model to compress whole turns: it reclaims more but costs a call and is lossy. Masking often frees enough on its own in file- and log-heavy sessions.
3. Append untouched until about 80% of the budget, then compact in one batch down to about 40%. The prefix is stable between compactions, so most turns hit the cache; you pay one planned miss for a long cheap stretch.
4. The summary dropped the hard constraints and the negative knowledge (failed attempts and why), and the goal wasn't pinned. Pin turn 1, use a schema with sections for constraints and ruled-out dead ends, and keep recent turns verbatim.
5. Every `tool_use` stays paired with its `tool_result` by ID, parallel calls stay together as a group, and role and special-block rules (such as signed thinking blocks) hold.
6. Each lossy summary drops detail from the previous one, so requirements fade. Keep durable state in files and git commits, hand off to a fresh session that reads them, and delegate noisy exploration to sub-agents.

</details>

## Related

- [Context and the context window](../01-how-llms-work/context-window.md): why input and output share a finite token limit, and why long contexts suffer from context rot and lost-in-the-middle.
- [Tokens](../01-how-llms-work/tokens.md): how token budgets are measured and why you must count with the target model's tokenizer.
- [Common terminology](../01-how-llms-work/common-terminology.md): short definitions of context engineering and harness engineering.
- [Building an agent by hand](../10-ai-agents/building-an-agent-by-hand.md): how compaction fits into the full agent loop alongside tool dispatch, truncation, prompt caching and cross-session handoffs.
- [Multi-agent systems](../10-ai-agents/multi-agent-systems.md): isolating noisy exploration in parallel sub-agents so the coordinating agent's context window stays clean.
- [What is MCP](../11-model-context-protocol/what-is-mcp.md): how MCP tool schemas and large tool outputs add context pressure and interact with prompt caching.
- [Prompt injection](../12-ai-safety-and-ethics/prompt-injection.md): keeping untrusted content out of privileged instructions and preventing injected directives from persisting through compaction summaries.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): measuring prompt-cache hit ratios, compaction overhead and session token budgets in production.
- [Deterministic evals](../14-llm-evaluations/deterministic-evals.md): grading end-state correctness and harness invariants across multi-turn agent runs.
- Prompt caching (section 02, not written yet): how prefix KV caching cuts input cost and latency, and why prefix stability matters.
- Memory systems (section 03, not written yet): persisting state across sessions outside the active context window.
- Long-context processing (section 03, not written yet): techniques for working with very large inputs when you cannot drop them.
- Multi-agent context: sharing and isolation (section 03, not written yet): offloading noisy exploration to sub-agents so the main window stays clean.
- Context failure modes (section 03, not written yet): context rot, distraction, poisoning and clash in long contexts.

## References

- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): compaction, tool-result clearing, structured note-taking and sub-agent isolation for long-running agents.
- [Unrolling the Codex agent loop (OpenAI)](https://openai.com/index/unrolling-the-codex-agent-loop/): how the Codex harness balances prompt caching with context compaction using `/responses/compact`.
- [Effective harnesses for long-running agents (Anthropic)](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents): bridging tasks that outlive a single compacted context window using progress files and git checkpoints.
- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows): how input, output and thinking tokens share the window budget.
- [Context Rot (Chroma research)](https://research.trychroma.com/context-rot): empirical measurements showing model accuracy drops as input length grows.
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172): why models use information at the start and end of long contexts better than information buried in the middle.
