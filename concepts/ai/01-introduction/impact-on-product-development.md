---
title: Impact on product development
track: ai
section: 01-introduction
group: Introduction
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Impact on product development

> **TL;DR:** LLMs change what a product can do (understand and write language, code and images) and how teams build it. Features become probabilistic, a prototype takes hours instead of weeks, quality is measured with evaluations instead of only exact tests, and every request has a cost that grows with usage.

## Why it matters

The way you plan, build, test and price a feature depends on whether its core is ordinary code or a model. Teams that build an LLM feature like ordinary software are often surprised twice: by how fast the demo works, and by how long it takes to make it dependable.

## How it works

### What changes for a feature

| Aspect | Ordinary feature | LLM-powered feature |
|---|---|---|
| Behaviour | Same input, same output | Output varies; it can be wrong and still sound sure |
| How it's built | Rules written in code | Instructions, examples and context given to a model |
| First prototype | Days to weeks | Hours: a prompt and an API call |
| Testing | Unit tests with exact expected values | Evaluations over many examples, scored by code, a model or people |
| Cost | Mostly fixed servers | Paid per token on every request; grows with traffic and prompt size |
| Speed | Milliseconds | Seconds; answers are usually streamed |
| How it fails | Errors and crashes | Made-up facts, refusals, off-topic answers, prompt injection |
| How it improves | Ship new code | Change the prompt, context or model, then re-run the evaluations |

### New kinds of features

- **Understanding messy input:** extracting fields from emails, invoices or PDFs; classifying and routing tickets.
- **Search by meaning:** finding documents that answer a question even when they don't share its words.
- **Writing:** summaries, drafts, replies, translations, product descriptions.
- **Natural-language interfaces:** "show me last month's refunds over $100" instead of a filter form.
- **Assistants and agents:** a model that takes steps on the user's behalf, using tools.

### What changes for the team

- **Prompts are code.** They are versioned, reviewed and tested like any other code.
- **Evaluations become the spec.** "Good" is written down as test cases with expected qualities, and product managers help define them.
- **Design plans for uncertainty.** Streaming so users see progress, showing sources, letting users edit or regenerate, and asking for confirmation before risky actions.
- **Cost is a product decision.** Which model, how much context, and how many calls per user action affect the margin of every request.

## In practice

A common timeline for an AI feature:

1. **Day 1:** a prototype with one prompt works on the five examples the team tried.
2. **Weeks 1 to 3:** the real work. Collect real inputs, build an evaluation set, find failure cases (long inputs, other languages, empty fields, hostile users), fix them, and re-measure after each change.
3. **Launch:** with tracing, cost alerts, a feedback button, and a fallback for when the model is slow or unavailable.
4. **After launch:** new failure cases from real users go into the evaluation set; model upgrades are tested against it before switching.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Demo-driven development.** A demo that works on hand-picked examples says little about real traffic.
- **No fallback.** Model APIs have outages and rate limits; the product needs a sensible behaviour when a call fails.
- **Unbounded cost.** Very long context, retries and agent loops can make one request cost far more than expected. Set limits.
- **AI where a rule would do.** If a regular expression or a lookup table solves it, it's cheaper, faster and fully predictable.
- **Over-trust.** Users may treat confident output as fact. Show sources where you can, and say when content is generated.

## Self-check

1. Give three ways testing an LLM feature differs from testing an ordinary feature.
2. Why does the prototype stage feel fast, and where does most of the effort go instead?
3. Name two UX patterns that help users deal with uncertain output.

<details>
<summary>Answers</summary>

1. Outputs vary, so you test many examples instead of one exact value; quality is scored (by code, a model or people) rather than checked for equality; and you re-run the whole evaluation set after any prompt, context or model change.
2. One prompt and an API call already produce impressive results on a few examples. Most of the effort goes into reliability: real data, edge cases, evaluation, cost limits, safety and fallbacks.
3. Any two of: streaming the answer, showing sources or citations, letting users edit or regenerate, confirming before risky actions, feedback buttons, labelling generated content.

</details>

## Related

- [What is an AI engineer](what-is-an-ai-engineer.md): the role that owns this work.
- [Training and inference](../02-how-llms-work/training-and-inference.md): why every request has a cost.
- [Large language models](../02-how-llms-work/large-language-models.md): where the "probabilistic" behaviour comes from.

## References

- [Building LLM applications for production](https://huyenchip.com/2023/04/11/llm-engineering.html): Chip Huyen on the gap between a demo and a product, cost and latency.
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents): when to keep things simple and when more complex systems pay off.
- [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer): how fast prototyping with models changed who builds AI products.
