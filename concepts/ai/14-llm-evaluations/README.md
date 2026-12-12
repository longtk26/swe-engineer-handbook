---
title: 14 LLM Evaluations
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 14 LLM Evaluations

How to measure whether an AI system's outputs are good: grading with code, with another model, or with people, and summing the results up as metrics. Evaluations come after building and observing an AI app, because you can only improve, compare or safely change what you can measure.

## Concepts

Grouped as on the roadmap.

### Evaluation Types

| Concept | Status | In one line |
|---|---|---|
| [Deterministic evals](deterministic-evals.md) | ✅ approved | Grading outputs and agent runs with code: matches, tests and state checks that always give the same verdict |
| Model-based evals | ⬜ not-started | Using an LLM as the judge when no rule can decide |
| Human evals | ⬜ not-started | People grading outputs, the ground truth for the other graders |
| Evaluation metrics | ⬜ not-started | Turning many scores into numbers you can compare |

### Evaluation Tools

| Concept | Status | In one line |
|---|---|---|
| Evaluation tools compared | ⬜ not-started | DeepEval, RAGAS and similar frameworks side by side |

## Before this section

- [13 LLM Observability](../13-llm-observability/): seeing what your AI app does in production.

## After this section

- 15 Regression Testing (not written yet): running evaluations on every change so nothing gets worse.
