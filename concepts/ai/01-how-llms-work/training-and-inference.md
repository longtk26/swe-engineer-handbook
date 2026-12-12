---
title: Training and inference
track: ai
section: 01-how-llms-work
group: Common Terminology
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-06
---

# Training and inference

> **TL;DR:** Training is how a model learns: its weights are adjusted over enormous datasets, once, at very high cost. Inference is using the trained model: the weights stay fixed, and each request runs the model to produce output. As an AI engineer you rarely train, but you pay for, wait on and optimise inference every day.

## Why it matters

The split explains several things you'll deal with constantly: why a model doesn't know recent events, why chatting with it doesn't teach it anything, why output tokens cost more than input tokens, and why long prompts make the first word of an answer appear later.

## How it works

![Training happens once and produces fixed weights; inference uses them on every request](diagrams/training-vs-inference.drawio.svg)

Training produces the weights; every request after that only reads them.

### Training

1. **Pre-training.** The model reads a huge amount of text and code (trillions of tokens) and learns to predict the next token. This takes large GPU clusters for weeks or months. The result is a *base model*: good at continuing text, not at following instructions.
2. **Post-training.** The base model is trained further so it becomes a useful assistant:
   - *Supervised fine-tuning (SFT):* training on example conversations written or checked by people, so it learns to follow instructions.
   - *Preference tuning:* training on pairs of answers where one was preferred, so it becomes more helpful and safer. RLHF (reinforcement learning from human feedback) and DPO (direct preference optimisation) are two ways to do this.
   - *Reinforcement learning on checkable tasks:* rewarding correct answers on problems like maths and code, which is how reasoning models learn to think step by step.

Labs combine these stages in different ways and don't publish every detail. What matters for you: once training ends, the weights are fixed and the model's knowledge stops at its *knowledge cutoff*.

### Inference

Each request runs the trained model in two phases:

1. **Prefill.** The model reads all your input tokens at once, in parallel. Long inputs make this phase longer, which delays the *time to first token*.
2. **Decode.** The model writes output tokens one at a time, each one needing another pass through the network. This is why output is slower and more expensive per token than input.

To avoid repeating work, the model keeps intermediate results for tokens it has already processed (the *KV cache*). Prompt caching in APIs uses the same idea across requests: when many requests start with the same text, its processing can be reused, which makes those requests cheaper and faster.

### Side by side

| | Training | Inference |
|---|---|---|
| When | Once per model version | On every request |
| Who does it | The model provider (or you, when fine-tuning) | Your application, through an API or your own servers |
| Cost | Very high, paid up front | Small per request, but it adds up with traffic |
| Do the weights change? | Yes | No |
| What you control | Data and training settings (only when fine-tuning) | Prompt, context, model choice, output length, caching |

## In practice

Every API response reports how many tokens it used, which is what you pay for:

```python
response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    messages=[{"role": "user", "content": "Summarise this report: ..."}],
)

usage = response.usage
print(usage.input_tokens, usage.output_tokens)

# Prices are per million tokens; take them from the provider's pricing page.
cost = usage.input_tokens / 1e6 * INPUT_PRICE + usage.output_tokens / 1e6 * OUTPUT_PRICE
```

Logging these numbers for every request is the start of cost monitoring.

## Pitfalls

- **Thinking feedback in a chat trains the model.** Nothing you say during inference changes the weights. To change behaviour, change the prompt or context, or fine-tune.
- **Forgetting output costs more.** Output tokens are usually priced several times higher than input tokens, and long answers are also slower.
- **Expecting recent knowledge.** For anything after the knowledge cutoff, or anything private, give the model the information (for example with RAG).
- **Ignoring time to first token.** A very long prompt makes users wait before anything appears; streaming and shorter context help.

## Self-check

1. Why doesn't a model learn from the conversations it has with users?
2. What are the two phases of inference, and which one is affected most by a long prompt?
3. Why are output tokens slower and more expensive than input tokens?
4. What does post-training add to a base model?

<details>
<summary>Answers</summary>

1. During inference the weights are fixed. Only training changes them.
2. Prefill (reading all input at once) and decode (writing output token by token). A long prompt mostly lengthens prefill, so the first token arrives later.
3. Input tokens are processed together in one parallel pass; each output token needs its own pass through the network, one after another.
4. It turns a text-continuing base model into an assistant that follows instructions, prefers helpful and safe answers, and (for reasoning models) works through problems step by step.

</details>

## Related

- [Large language models](large-language-models.md): what is being trained.
- [Fine-tuning](fine-tuning.md): training you can do yourself on top of a trained model.
- [Tokens](tokens.md): the unit that inference cost and speed are measured in.
- [Common terminology](common-terminology.md): includes inference engineering, the work of making inference fast and cheap.
- [Context and the context window](context-window.md): why long inputs slow down prefill and cost more.
- [Sampling parameters](sampling-parameters.md): how each output token is picked during decode.
- [Transformers](transformers.md): the network design that reads the tokens and predicts the next one.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): monitoring TTFT, TPOT/ITL, prompt-cache hit rates, token buckets and GPU KV-cache saturation.
- [Deterministic evals](../14-llm-evaluations/deterministic-evals.md): the code-based verifiers that score checkable tasks, in evals and as rewards in reinforcement learning.

## References

- [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165): the GPT-3 paper, showing what large-scale pre-training makes possible.
- [Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155): the InstructGPT paper on supervised fine-tuning and RLHF.
- [Direct Preference Optimization](https://arxiv.org/abs/2305.18290): a simpler alternative to RLHF for preference tuning.
- [Efficient Memory Management for LLM Serving with PagedAttention](https://arxiv.org/abs/2309.06180): how the KV cache is managed in fast inference servers like vLLM.
