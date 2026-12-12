---
title: 10 AI Agents
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 10 AI Agents

Models that decide which tools to call, inspect the results and repeat in a loop until a task is finished. Agents come after prompting, context management and retrieval because a working agent combines all three inside a runtime loop that interacts with files, APIs and other systems.

![How AI agent concepts fit together around the agent loop](diagrams/ai-agents-overview.drawio.svg)

**In short:** an agent wraps a reasoning-and-tool loop inside a harness (built by hand or via an SDK) and scales out to multiple agents when one loop is not enough.

## Concepts

Grouped as on the roadmap.

### AI Agents

| Concept | Status | In one line |
|---|---|---|
| What is an AI agent | ⬜ not-started | Autonomous tool-using loops vs fixed workflows, and when each fits |
| Agent use cases | ⬜ not-started | Where agents add value over single-shot prompts or pipelines |
| ReAct | ⬜ not-started | Interleaving reasoning steps with tool actions and observations |
| Tools and function calling | ↪ 02 Function calling | How models request external tools with structured arguments |
| [Multi-agent systems](multi-agent-systems.md) | 📝 draft | Coordinating specialised agents with delegation, isolation and handoffs |

### Building AI Agents

| Concept | Status | In one line |
|---|---|---|
| [Building an agent by hand](building-an-agent-by-hand.md) | 📝 draft | Writing the agent loop and harness directly against a model API: tool dispatch, permissions, context management and recovery |
| Agent SDKs compared | ⬜ not-started | OpenAI Agents SDK, Claude Agent SDK, Vertex AI Agent Builder and Google ADK side by side |

## Before this section

- 09 RAG (not written yet): retrieving relevant documents before generating an answer.

## After this section

- [11 Model Context Protocol (MCP)](../11-model-context-protocol/): the standard way to connect agents and models to external tools and data.
