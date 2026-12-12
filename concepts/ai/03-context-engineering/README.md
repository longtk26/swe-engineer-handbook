---
title: 03 Context Engineering
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 03 Context Engineering

Choosing, structuring and managing everything a model sees in a request—not only the prompt, but retrieved documents, tool outputs, conversation history and memory. Context engineering comes right after prompting because real applications and agents quickly outgrow static prompts and fail unless the finite context window is curated dynamically.

![Context engineering: sources, retrieval, memory, compaction and sub-agents feed a context layer that builds each request](diagrams/section-overview.drawio.svg)

**In short:** every request is assembled from several streams (retrieved data, memory, shrunken history, sub-agent answers), and each concept below controls one stream.

## Concepts

Grouped as on the roadmap.

### Fundamentals

| Concept | Status | In one line |
|---|---|---|
| Context vs prompt engineering | ⬜ not-started | How managing the full runtime context goes beyond writing static instructions |
| The context layer | ⬜ not-started | The middleware layer that assembles, filters and governs what reaches the model |
| Context sources | ⬜ not-started | Where runtime context comes from: files, databases, APIs, history and MCP servers |
| Context security | ⬜ not-started | Keeping untrusted data, secrets and access boundaries safe inside model inputs |
| Context evaluation | ⬜ not-started | Measuring whether the model got the right information, not just whether the answer looks good |

### Context Eng. Techniques

| Concept | Status | In one line |
|---|---|---|
| RAG and dynamic filters | ⬜ not-started | Narrowing retrieved context at query time with metadata, permissions and recency filters |
| Memory systems | ⬜ not-started | Storing and recalling state and historical context across turns and sessions |
| [Context compaction](context-compaction.md) | 📝 draft | Pruning stale tool outputs and summarising older turns to keep long sessions accurate, fast and inside the window |
| Long-context processing | ⬜ not-started | Handling very large inputs effectively when you cannot drop them |
| Multi-agent context: sharing and isolation | ⬜ not-started | Deciding what sub-agents share and what stays isolated so noisy work doesn't bloat the main window |
| Context failure modes | ⬜ not-started | Context rot, distraction, poisoning and conflicting instructions in long inputs |

### Tools & Context Warehouses

| Concept | Status | In one line |
|---|---|---|
| Context warehouses compared | ⬜ not-started | modus, DataHub, Atlan and PostHog side by side for organising and serving context |

## Before this section

- 02 Prompt Engineering (not written yet): writing clear instructions, structured outputs, function calling and prompt caching.

## After this section

- 04 Types of Models (not written yet): pre-trained, closed, open and self-hosted models, and where to get them.
