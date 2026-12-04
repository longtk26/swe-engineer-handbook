---
title: 02 How LLMs Work
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 02 How LLMs Work

The basics of large language models that the rest of the track builds on: what a model is, how it is trained and used, what tokens and context windows are, and how it picks each word. You don't need the maths, but you do need these ideas to understand cost, speed, limits and odd behaviour.

![How an LLM turns your text into an answer, one token at a time](diagrams/generation-loop.drawio.svg)

The model never writes a whole answer at once: it predicts one token, adds it to the context, and repeats until it decides to stop or hits the output limit.

## Concepts

### Common Terminology

| Concept | Status | In one line |
|---|---|---|
| [Large language models](large-language-models.md) | 📝 draft | A model trained on huge amounts of text to predict the next token |
| [Training and inference](training-and-inference.md) | 📝 draft | Learning the weights once vs using them on every request |
| [Fine-tuning](fine-tuning.md) | 📝 draft | Extra training on your own examples to change a model's behaviour |
| [Common terminology](common-terminology.md) | 📝 draft | Short definitions of the terms used across the track, with links to their sections |

### Core LLM Elements

| Concept | Status | In one line |
|---|---|---|
| [Tokens](tokens.md) | 📝 draft | The pieces of text a model reads and writes, and the unit of cost and limits |
| [Context and the context window](context-window.md) | 📝 draft | Everything the model sees in one request, and the limit on how much that can be |
| [Sampling parameters](sampling-parameters.md) | 📝 draft | Temperature, top-k, top-p and penalties: how the next token is picked |

Suggested reading order: large language models → tokens → context window → sampling parameters → training and inference → fine-tuning. Use common terminology as a glossary.

## Before this section

- [01 Introduction](../01-introduction/): what an AI engineer does.

## After this section

- 03 Prompt Engineering (not written yet): writing instructions a model follows well.
