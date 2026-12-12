---
title: 13 LLM Observability
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 13 LLM Observability

Seeing what AI applications and autonomous agents actually do in production: tracing multi-turn model and tool calls, monitoring token consumption, cache efficiency and streaming latency, and catching regressions or runaway spend before users complain. Observability comes after agents, MCP and safety because once a system makes non-deterministic decisions across many turns and external tools, you cannot debug, optimise or evaluate it without structured telemetry.

![How the section's concepts fit: tracing and cost monitoring feed production monitoring, which leads to evaluations](diagrams/llm-observability-overview.drawio.svg)

**In short:** tracing tells you what happened, cost and latency monitoring tells you what it cost and how fast it ran, and production monitoring turns both into alerts that lead into evaluations.

## Concepts

Grouped as on the roadmap.

### LLM Observability

| Concept | Status | In one line |
|---|---|---|
| Tracing and logging | ⬜ not-started | Recording hierarchical traces of prompts, tool calls, sub-agents and structured logs across multi-turn runs |
| [Cost and latency monitoring](cost-and-latency-monitoring.md) | 📝 draft | Measuring TTFT, ITL/TPOT, token buckets, prompt-cache efficiency, GPU saturation and unit economics in LLM apps and agents |
| Production monitoring | ⬜ not-started | Dashboards, SLOs, drift detection, quality signals and alerting for live AI services |

### Observability Tools

| Concept | Status | In one line |
|---|---|---|
| Observability tools compared | ⬜ not-started | LangSmith, Langfuse, Helicone and Arize AI side by side |

## Before this section

- [12 AI Safety and Ethics](../12-ai-safety-and-ethics/): prompt injection, privacy, bias, moderation and safe defaults.

## After this section

- [14 LLM Evaluations](../14-llm-evaluations/): measuring whether model and agent outputs are actually good.
