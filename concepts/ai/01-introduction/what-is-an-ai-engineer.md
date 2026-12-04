---
title: What is an AI engineer
track: ai
section: 01-introduction
group: Introduction
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# What is an AI engineer

> **TL;DR:** An AI engineer builds software products and features on top of AI models that already exist, mostly large language models reached through an API, instead of training models from scratch. The job is software engineering plus the skills that make an unpredictable model reliable: writing instructions, giving it the right context, connecting it to tools, and measuring whether its output is good.

## Why it matters

Since about 2022, models such as GPT, Claude and Gemini have made it possible for an ordinary product team to ship features that used to need a research team: summarising, searching by meaning, answering questions about documents, extracting data from messy text, writing code, and automating multi-step tasks. A role grew up around this work. The essay *The Rise of the AI Engineer* (Latent Space, 2023) gave it its name and described it as a software engineer who specialises in building with models rather than building the models.

## How it works

Most AI features go through the same steps, and the AI engineer owns all of them:

1. **Frame the problem.** Is AI the right tool here, or would a simple rule do? What does a good answer look like, and how bad is a wrong one?
2. **Choose a model.** Trade off quality, cost, speed, privacy, and whether it can run on your own servers.
3. **Design the prompt and context.** Write the instructions, add examples, and decide what data the model sees: documents, user history, tool results.
4. **Build the software around it.** API calls, streaming, retries, rate limits, structured output, the UI, and fallbacks for when the model fails.
5. **Evaluate.** Build a set of test cases and score the outputs with code, another model, or people. Change one thing, measure again.
6. **Ship and watch.** Trace each request, track cost and latency, collect user feedback, and guard against misuse.
7. **Improve.** Better context, a newer model, and only if needed, fine-tuning.

### Roles and responsibilities

| Area | What the AI engineer does |
|---|---|
| Model integration | Calls model APIs and SDKs, handles streaming, errors, timeouts and rate limits |
| Prompts and context | Writes and versions instructions; decides what information goes into each request |
| Retrieval (RAG) | Builds pipelines that find the right company data and pass it to the model |
| Agents and tools | Lets the model call functions and APIs, often through MCP, and keeps that safe |
| Evaluation | Builds test sets and scoring, and decides when a change is an improvement |
| Observability and cost | Logs and traces requests, watches token usage, latency and spend |
| Safety | Defends against prompt injection, protects personal data, adds moderation |
| Product work | Works with product managers and designers on what to build and how to present uncertain output |

### Skills

- **Strong software engineering:** APIs, backends, data handling, testing, deployment. This is most of the job.
- **How models behave:** tokens, context windows, sampling, and typical failures (see [02 How LLMs Work](../02-how-llms-work/)).
- **An evaluation habit:** never trusting a change because one example looked better.
- **Product sense:** knowing where AI helps users and where it gets in the way.

Deep maths and training models from scratch are useful but not required. They belong more to the [ML engineer](ai-engineer-vs-ml-engineer.md).

## In practice

At its core, a model is an API call. Everything else in the job is about what goes into that call and what you do with what comes out:

```python
from anthropic import Anthropic

client = Anthropic()  # reads ANTHROPIC_API_KEY from the environment

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    system="You summarise customer support tickets in two sentences.",
    messages=[{"role": "user", "content": ticket_text}],  # the ticket to summarise
)

for block in response.content:
    if block.type == "text":
        print(block.text)
```

A typical task: "add a *summarise this ticket* button to the support tool." The first version takes an afternoon. Making it dependable takes the rest of the work: a set of 50 real tickets to test against, a rule for what a good summary contains, handling of very long tickets, a cost limit per summary, a fallback when the API is down, and a way for agents to flag bad summaries.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Treating the model like a normal function.** The same input can give different outputs, and wrong answers can sound confident. Test with many examples, not one.
- **Shipping on a "vibe check".** Without an evaluation set, you can't tell whether a prompt change helped or broke other cases.
- **Starting with the most complex tool.** Try a single, well-written prompt before reaching for agents, multi-step pipelines or fine-tuning.
- **Ignoring cost and latency until launch.** Long prompts and many calls add up quickly at real traffic.
- **Forgetting that input can attack you.** User messages and retrieved documents can contain instructions that try to take over the model ([prompt injection](../README.md#13-ai-safety-and-ethics)).

## Self-check

1. What does an AI engineer usually start from, and what do they produce?
2. Name four responsibilities of an AI engineer besides writing prompts.
3. Why is evaluation part of the core job rather than an extra?

<details>
<summary>Answers</summary>

1. They start from a pre-trained model (usually through an API) and produce a product feature or application that uses it.
2. Any four of: model integration, context and retrieval (RAG), agents and tools, evaluation, observability and cost, safety, product collaboration.
3. Model output varies and can be wrong in ways that look right. The only way to know whether a change helps is to measure it on many examples, so evaluation plays the role that unit tests play in ordinary code.

</details>

## Related

- [AI engineer vs ML engineer](ai-engineer-vs-ml-engineer.md): how this role differs from building models.
- [Impact on product development](impact-on-product-development.md): what changes for the product and the team.
- [Large language models](../02-how-llms-work/large-language-models.md): the models an AI engineer builds on.

## References

- [AI Engineer roadmap](https://roadmap.sh/ai-engineer): the roadmap this track follows.
- [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer): the 2023 essay that named and described the role.
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents): Anthropic's advice to start with the simplest approach that works.
