---
title: 12 AI Safety and Ethics
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 12 AI Safety and Ethics

How to keep AI applications and autonomous agents safe when they handle untrusted input, private data and real tools. This section follows agents and MCP because once a model can read external files, call APIs and run commands, safety cannot stay in prompt wording—it has to be engineered into the harness, sandbox and evaluation loop.

![How the section's concepts fit: understand the issues, then apply the best practices](diagrams/ai-safety-overview.drawio.svg)

**In short:** prompt injection is the first issue to understand, because the practices that follow (moderation, adversarial testing, guardrails) exist to contain it and its relatives.

## Concepts

Grouped as on the roadmap.

### Understanding AI Safety Issues

| Concept | Status | In one line |
|---|---|---|
| [Prompt injection](prompt-injection.md) | 📝 draft | Untrusted input hijacking a model's instructions, and how harnesses and sandboxes contain the blast radius |
| Security and privacy | ⬜ not-started | Protecting credentials, PII, tenant boundaries and training or logging data in AI apps |
| Bias and fairness | ⬜ not-started | How training data and prompts produce unfair outputs, and how to measure and reduce them |

### Safety Best Practices

| Concept | Status | In one line |
|---|---|---|
| Content moderation | ⬜ not-started | Screening inputs and outputs for unsafe or policy-violating content |
| Adversarial testing | ⬜ not-started | Red-teaming prompts, tools and agents systematically before release |
| Safety best practices | ⬜ not-started | Practical guardrails: end-user IDs, input/output constraints, robust prompting and abuse monitoring |

## Before this section

- [11 Model Context Protocol (MCP)](../11-model-context-protocol/): the standard way to connect models and agent harnesses to external tools and data.

## After this section

- [13 LLM Observability](../13-llm-observability/): tracing, logging and monitoring what AI apps and agents do in production.
