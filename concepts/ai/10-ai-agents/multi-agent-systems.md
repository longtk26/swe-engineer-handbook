---
title: Multi-agent systems
track: ai
section: 10-ai-agents
group: AI Agents
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Multi-agent systems

> **TL;DR:** A multi-agent system splits work across several LLM loops—each with its own context window, prompt and tools—coordinated by a harness or lead agent. It pays off on parallel read-only exploration and isolated domains, keeping noise out of the lead's context. Start with one agent and split only when isolation, parallelism or permissions justify the extra token cost.

## The problem

Suppose one coding agent investigates a checkout timeout across four microservices. Checking them serially takes four minutes while 60,000 tokens of raw logs flood the [context window](../01-how-llms-work/context-window.md), triggering *context rot* well before the token limit.

Loading every service playbook and write tool into that loop bloats the prompt, degrades tool choice and widens the blast radius of a mistake or [prompt injection](../12-ai-safety-and-ethics/prompt-injection.md).

![Three ways a single agent breaks on a four-service outage](diagrams/single-agent-bottlenecks.drawio.svg)

**In short:** one loop breaks when serial checks stall latency, raw outputs drown signal, or mixed tools widen the blast radius.

*How do you split work across isolated agents without multiplying bugs, latency or token bills?*

## How it works

![Orchestrator–worker flow from delegation contracts to final synthesis](diagrams/orchestrator-worker-flow.drawio.svg)

**In short:** a lead agent delegates bounded slices through harness gates so parallel workers absorb raw noise in fresh windows and return compact results for one synthesis.

1. **Lead writes contracts:** splits the goal into non-overlapping slices with scope, rules and output caps.
2. **Harness gate:** enforces depth, shared budget, concurrency and least-privilege tools in code.
3. **Parallel workers:** each runs in a fresh window with narrowed tools; timeouts stay isolated.
4. **Structured results:** workers save bulky artifacts to disk and return short summaries plus status (`ok`, `timeout`, `error`).
5. **Lead synthesises:** merges findings into one reply or applies edits single-threaded.

### When to split (and when not to)

Multi-agent runs often spend 10–15× the tokens of a chat turn and drop constraints across handoffs, so splitting early hurts cost and accuracy.

| Situation | Better fit | Why |
|---|---|---|
| Coupled edits to shared files | Single agent + [compaction](../03-context-engineering/context-compaction.md) | Implicit decisions clash across writers |
| Parallel read-only exploration | Orchestrator + sub-agents | Concurrent search; noise stays isolated |
| Separate domains or approvals | Specialist agents | Smaller toolsets and least privilege |
| High-stakes generation | Generator + verifier loop | Fresh reviewer + code checks catch bugs |

Use a fixed workflow for predictable steps, and skip human org charts ("PM", "dev", "QA"): split only for isolation, parallelism or permissions.

### Core orchestration topologies

Different tasks need different control flows—keeping one lead in charge behaves very differently from transferring a user straight to a specialist.

![Agents as tools vs handoffs control flow](diagrams/orchestration-patterns.drawio.svg)

**In short:** with **agents as tools**, the lead stays in control and writes the reply; with **handoffs**, a router transfers control to a specialist that replies directly.

| Pattern | Control flow | Best for | Main risk |
|---|---|---|---|
| **Agents as tools** | Lead calls workers; owns reply | Research, repo search, guardrails | Over-spawning, vague briefs |
| **Handoffs** | Router transfers (`transfer_to_*`) | Domain routing with personas | Ping-ponging, lost context |
| **Pipeline / verifier** | Code chains A → B or loops Critic | Pipelines, patch review | Infinite loops without cap |
| **Shared-board swarm** | Peers claim tasks on a board | Loosely coupled dynamic work | Hard to bound and debug |

### Delegation contracts and context sharing

Vague briefs ("fix auth") cause a **"telephone game"** where workers miss rules or repeat dead ends, while forwarding full transcripts kills isolation and spikes cost.

- **Non-overlapping scope:** state each worker's exact slice and what siblings own.
- **Pinned rules + file pointers:** pass hard constraints and paths to shared files (plans, specs, checklists), not full transcripts.
- **Scoped tools + output cap:** grant minimum tools and cap replies (paths, lines, ~1,000 tokens); write bulky data to disk.
- **Effort scaling:** zero workers for simple lookups; 3–5 parallel workers for broad audits.
- **Cache-friendly prefixes:** keep static worker prompts and sorted tool schemas identical (or fork the parent's exact prefix when history is needed).

### Parallel reads vs parallel writes

Parallel read-only workers cut latency to the slowest worker with zero races, while parallel writers clash on implicit decisions (names, types, signatures) and corrupt shared files.

1. **Parallel explorers + single writer:** fan out read-only workers per service or [MCP](../11-model-context-protocol/what-is-mcp.md) source, then let one lead edit sequentially (safest default).
2. **Disjoint ownership:** lock interfaces first and enforce path boundaries in harness code.
3. **Isolated worktrees + merge gates:** run each writer in its own git worktree or container, merging behind deterministic build and test checks.

### Harness controls for production

Prompts cannot stop spawn storms, runaway bills or one flaky worker crashing a batch—enforce limits in code:

| Control | Harness enforcement | Prevents |
|---|---|---|
| **Depth & budgets** | Cap `max_depth` (1–2), strip spawn at leaves, share spend/`max_turns` | Spawn storms, quota drain |
| **Concurrency** | Gate active workers with a semaphore | `429` storms, CPU thrashing |
| **Least privilege** | Intersect tools/paths with a strict allowlist | Injection privilege escalation |
| **Failure isolation** | Catch worker errors/timeouts; return per-task status | One error killing siblings |
| **Model routing** | Strong lead; fast/cheap workers for search/parsing | Frontier cost on routine work |
| **Tracing & draining** | Propagate `trace_id`/`parent_span_id`; pin runs to deploy version | Blind debugging, mid-run kills |

## In practice

Extending [Building an agent by hand](building-an-agent-by-hand.md), sub-agent delegation is a tool wrapping the same loop with depth, permission, semaphore, timeout and budget guards:

```python
MAX_DEPTH, READ_ONLY = 1, {"read_file", "grep", "glob"}
POOL = asyncio.Semaphore(4)

async def run_subagent(task_id, brief, tools, depth, budget, run_loop, timeout=90):
    if depth >= MAX_DEPTH or not budget.has_remaining():
        return {"id": task_id, "status": "blocked", "summary": "Cap reached."}
    async with POOL:
        try:
            res = await asyncio.wait_for(
                run_loop(system=WORKER_PROMPT, tools=set(tools) & READ_ONLY,
                         user_msg=brief, max_turns=8, budget=budget),
                timeout=timeout,
            )
            return {"id": task_id, "status": "ok", "summary": res.final_text[:4000]}
        except Exception as exc:
            return {"id": task_id, "status": type(exc).__name__, "summary": str(exc)}
```

`asyncio.gather` runs workers concurrently while isolating failures, and static `WORKER_PROMPT` preserves prompt caching. In maker–checker flows, run code checks (compiler, tests) before a fresh reviewer inspects the diff, capped at 2–3 rounds.

## Pitfalls

- **Splitting too early:** adding agents before tuning one agent and [compaction](../03-context-engineering/context-compaction.md) adds 5–15× token spend for little gain.
- **Parallel writers on shared files:** concurrent edits clash semantically; serialise writes or isolate worktrees behind merge tests.
- **Vague briefs ("telephone game"):** drop constraints and dead ends; pass scope, pinned rules and shared file pointers.
- **Unbounded spawns or wide tools:** enforce `max_depth`, tree budgets and allowlists in code against [prompt injection](../12-ai-safety-and-ethics/prompt-injection.md).
- **Unguarded gather or chatter evals:** isolate worker errors, track critical-path latency and tree cost in [cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md), and grade final state with [deterministic evals](../14-llm-evaluations/deterministic-evals.md).

## Self-check

1. Why avoid starting with a four-agent hierarchy ("planner", "coder", "tester", "reviewer"), and when does splitting pay off?
2. How do **agents as tools** and **handoffs** differ in control flow, guardrails and reply ownership?
3. Why do parallel read-only workers succeed while parallel writers fail, and what two designs make parallel edits safe?
4. Four workers run: two succeed, one hits `429` and one times out. How should the harness handle each, protect caches and trace the run?

<details>
<summary>Answers</summary>

1. Early splitting multiplies spend (10–15× chat baselines), drops context across handoffs and causes clashing edits. Split for parallel read-only exploration, separate tool/permission boundaries, or independent verification.
2. **Agents as tools** keep one lead in control to call bounded workers, enforce guardrails and write the reply. **Handoffs** transfer active control to a specialist that replies directly with its own prompt and tools.
3. Read-only workers cannot corrupt state and isolate noise; parallel writers embed clashing implicit decisions (names, types, invariants). Safe designs: parallel explorers + single writer, or isolated git worktrees with disjoint ownership behind deterministic build/test gates.
4. Retry `429` with backoff and jitter inside the semaphore; isolate the timeout so finished siblings survive and return structured results. Keep static worker prompts and sorted tools identical (or fork parent prefixes) for caching, and trace one root `trace_id` with child `parent_span_id` spans logging per-worker tokens and critical-path latency.

</details>

## Related

- [Building an agent by hand](building-an-agent-by-hand.md): single-agent loop, permissions and recovery.
- [Context compaction](../03-context-engineering/context-compaction.md): shrinking histories vs offloading to sub-agents.
- [Context and the context window](../01-how-llms-work/context-window.md): attention budgets and context rot.
- [What is MCP](../11-model-context-protocol/what-is-mcp.md): scoping tool servers per specialist.
- [Deterministic evals](../14-llm-evaluations/deterministic-evals.md): grading merged end-state and budgets.
- What is an AI agent (section 10, not written yet): workflows vs loops.
- Agent SDKs compared (section 10, not written yet): sub-agents and handoffs across SDKs.
- Multi-agent context: sharing and isolation (section 03, not written yet): shared state and prefix forking.
- Tracing and logging (section 13, not written yet): hierarchical `trace_id` and spans.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): token amplification, budgets and critical-path latency.
- [Prompt injection](../12-ai-safety-and-ethics/prompt-injection.md): preventing worker privilege escalation.

## References

- [How we built our multi-agent research system (Anthropic)](https://www.anthropic.com/engineering/multi-agent-research-system): orchestrator–worker design, effort scaling, 15× tokens and rainbow deploys.
- [Building effective agents (Anthropic)](https://www.anthropic.com/engineering/building-effective-agents): parallelisation, orchestrator–workers, evaluator–optimiser and starting simple.
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): sub-agent isolation for clean lead contexts.
- [Don't Build Multi-Agents (Cognition)](https://cognition.ai/blog/dont-build-multi-agents): fragmented context and conflicting parallel writers.
- [OpenAI Agents SDK Documentation](https://openai.github.io/openai-agents-python/): agents as tools vs peer handoffs.
- [Multi-Agent Systems (Google ADK docs)](https://google.github.io/adk-docs/agents/multi-agents/): sequential, parallel, loop and coordinator patterns.
