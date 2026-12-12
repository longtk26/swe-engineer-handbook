---
title: Common terminology
track: ai
section: 01-how-llms-work
group: Common Terminology
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-04
---

# Common terminology

> **TL;DR:** A glossary of the terms you'll meet across the AI engineer track, each in a few sentences, with a link to where it's explained in full. Use it to get the big picture first, and to look up a term later.

## Why it matters

AI engineering has a lot of vocabulary, and many terms depend on each other: RAG needs embeddings and vector databases, agents need tools and context. A short definition of each, in one place, makes the later sections easier to follow.

## How it works

### Models and how they run

**AI vs AGI.** *AI* (artificial intelligence) is the broad field of making systems do tasks that normally need human intelligence. Today's systems, LLMs included, are very capable but still uneven: excellent at some tasks, weak at others. *AGI* (artificial general intelligence) means a system that can learn and do most intellectual work a person can, at human level or better. There's no agreed definition or test for AGI, and when or whether it will arrive is debated.

**Large language model (LLM).** A neural network trained on huge amounts of text to predict the next token, which lets it write, summarise, translate and code. → [Large language models](large-language-models.md)

**Transformer.** The neural network design inside almost every LLM: a stack of blocks in which *attention* lets each token take information from the tokens before it. → [Transformers](transformers.md)

**Training.** Adjusting a model's weights by showing it data; done once per model version, at high cost. → [Training and inference](training-and-inference.md)

**Inference.** Running a trained model to get output. Every API call is inference. → [Training and inference](training-and-inference.md)

**Fine-tuning.** Extra training of an existing model on your own examples, to change its behaviour. → [Fine-tuning](fine-tuning.md)

**Inference engineering.** Making models run fast and cheaply in production, mostly when you host them yourself: batching many requests together, caching work for repeated prompt starts, quantisation (storing weights with fewer bits), speculative decoding (a small model drafts tokens that the big model checks), choosing GPUs, and using serving engines such as vLLM.

### Inputs and context

**Context window.** The maximum number of tokens a model can take in one request, input and output together. → [Context and the context window](context-window.md)

**Prompt engineering.** Writing the instructions and examples you give a model so it reliably does what you want. → Section 02 (not written yet)

**Context engineering.** Deciding everything the model sees in a request, not only the prompt: retrieved documents, conversation history, tool results, memory, and what to leave out. → Section 03 (not written yet)

### Search over your own data

**Embeddings.** Lists of numbers that represent the meaning of a piece of text (or an image), so that similar meanings have similar numbers. → Section 06 (not written yet)

**Vector databases.** Databases that store embeddings and quickly find the ones closest to a query. → Section 08 (not written yet)

**RAG (retrieval-augmented generation).** Finding relevant documents first, then giving them to the model with the question, so it answers from your data instead of only its training. → Section 09 (not written yet)

### Systems that act

**AI agents.** Systems where a model decides which tools to call, sees the results, and repeats until a task is done. → Section 10 (not written yet)

**Harness engineering.** Building the software around a model that turns it into a working agent: the loop that calls the model, the tools it can use, how its context is assembled and trimmed, permissions, retries, and how progress is saved across long tasks. Claude Code, for example, is a harness around Claude models. The same model can perform very differently in a good or a poor harness.

## In practice

How the terms fit together in a typical "chat with your documents" feature:

1. Documents are split up and turned into **embeddings**, stored in a **vector database**.
2. A user's question is embedded too, and the closest document pieces are found (**RAG**).
3. Those pieces, the instructions (**prompt engineering**) and the chat history are assembled into the request (**context engineering**), which must fit in the **context window**.
4. The **LLM** runs (**inference**) and writes the answer.
5. If it can also call tools, such as looking up an order, it's an **agent**, and the code running that loop is its **harness**.

## Pitfalls

- **Mixing up training and inference.** Using a model, even a lot, doesn't train it.
- **Using "AI" and "AGI" as if they were the same.** Current products are AI; AGI is a debated future idea.
- **Treating prompt and context engineering as the same thing.** The prompt is one part of the context; context engineering also covers what data, history and tool results go in.

## Self-check

1. In one sentence each: what's the difference between training, inference and fine-tuning?
2. Which three terms from this page does RAG depend on?
3. What's the difference between an agent and its harness?

<details>
<summary>Answers</summary>

1. Training creates a model's weights from data; inference runs the trained model to get output; fine-tuning is extra training of an existing model on your own examples.
2. Embeddings, vector databases and the context window (the retrieved text must fit in it). Inference and the LLM itself too.
3. The agent is the overall system that uses a model to decide and act; the harness is the code around the model that runs the loop, provides tools, manages context and enforces permissions.

</details>

## Related

- [Large language models](large-language-models.md)
- [Training and inference](training-and-inference.md)
- [Fine-tuning](fine-tuning.md)
- [Context and the context window](context-window.md)
- [Tokens](tokens.md)
- [Transformers](transformers.md)
- [Context compaction](../03-context-engineering/context-compaction.md): pruning and summarising long histories to stay within the context window.
- [Building an agent by hand](../10-ai-agents/building-an-agent-by-hand.md): how the agent loop and harness work in code.

## References

- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): Anthropic on context engineering and how it differs from prompt engineering.
- [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents): Anthropic on designing the harness around a model.
- [vLLM documentation](https://docs.vllm.ai/en/latest/): a widely used open-source engine for fast model serving.
