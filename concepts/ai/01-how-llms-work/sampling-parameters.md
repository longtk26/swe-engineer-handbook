---
title: Sampling parameters
track: ai
section: 01-how-llms-work
group: Core LLM Elements
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-04
---

# Sampling parameters

> **TL;DR:** At each step the model gives a probability to every possible next token; sampling parameters control how one is picked. *Temperature* makes the choice more or less random, *top-k* and *top-p* cut off unlikely tokens, and *repetition penalties* discourage repeating. You set them freely on open models you run yourself, but many hosted models, especially reasoning models, no longer accept them: Claude's current models reject them, for example.

## Why it matters

These settings explain why the same prompt can give different answers, why a model sometimes rambles or loops, and how to make output more predictable or more varied. They also come up in every open-model tool (Hugging Face, Ollama, vLLM) and in older code you'll maintain.

## How it works

![From scores to a chosen token: temperature, top-k, top-p, then a random pick](diagrams/sampling-pipeline.drawio.svg)

Each step narrows or reshapes the choice; the final pick is random among what's left.

1. **Scores.** The model outputs a score (*logit*) for every token in its vocabulary.
2. **Temperature.** Scores are divided by the temperature before being turned into probabilities. Below 1, likely tokens become even more likely (more predictable). Above 1, the probabilities even out (more varied, more mistakes). Close to 0, the model almost always picks the single most likely token (*greedy* decoding).
3. **Top-k.** Keep only the *k* most likely tokens.
4. **Top-p (nucleus sampling).** Keep the smallest group of most likely tokens whose probabilities add up to at least *p* (for example 0.9). Unlike top-k, the group grows when the model is unsure and shrinks when it's confident.
5. **Pick.** Rescale the remaining probabilities to add up to 1 and pick one at random.

### Repetition penalties

| Setting | How it works | Where you'll see it |
|---|---|---|
| Repetition penalty | Lowers the score of any token that already appeared; 1.0 means off, higher means stronger | Hugging Face (`repetition_penalty`), Ollama (`repeat_penalty`) |
| Frequency penalty | Lowers a token's score more the more times it has appeared | OpenAI-style APIs |
| Presence penalty | Lowers a token's score by a fixed amount once it has appeared at all, nudging toward new topics | OpenAI-style APIs |

### A worked example

Say the text so far is "The cat sat on the" and the model's probabilities for the next token are:

| Token | Temperature 1 (as is) | Temperature 0.5 | Temperature 2 |
|---|---|---|---|
| mat | 0.50 | 0.73 | 0.35 |
| sofa | 0.25 | 0.18 | 0.25 |
| floor | 0.15 | 0.07 | 0.19 |
| roof | 0.07 | 0.01 | 0.13 |
| moon | 0.03 | < 0.01 | 0.09 |

- **Top-k = 3** keeps mat, sofa and floor, rescaled to 0.56, 0.28 and 0.17.
- **Top-p = 0.7** adds tokens from the top until the total reaches 0.7: mat (0.50), then sofa (0.75). Only those two remain.
- **Temperature 0.5** makes "mat" much more likely; **temperature 2** gives even "moon" a real chance.

### Typical settings

| Task | Temperature |
|---|---|
| Extraction, classification, code | Low (around 0 to 0.3) |
| General chat and writing | Medium (around 0.7 to 1) |
| Brainstorming, creative variety | Higher (1 or above) |

A common recommendation is to adjust temperature *or* top-p, not both at once.

### Where you can set them

| Where | What you can set |
|---|---|
| Open models with Hugging Face Transformers | `temperature`, `top_k`, `top_p`, `repetition_penalty` (with `do_sample=True`) |
| Ollama | `temperature`, `top_k`, `top_p`, `repeat_penalty`, `min_p` and more |
| Claude API | Not on current models: sending `temperature`, `top_p` or `top_k` returns an error. From API version `2026-10-21` this applies to every Claude model. Control output with the prompt, and reasoning depth with the `effort` setting. |
| Other hosted APIs | Varies by model; reasoning models often accept fewer of these settings. Check the model's API reference. |

## In practice

With a local open model in Ollama:

```bash
curl http://localhost:11434/api/generate -d '{
  "model": "llama3.2",
  "prompt": "Give me three names for a coffee shop.",
  "stream": false,
  "options": {
    "temperature": 1.0,
    "top_p": 0.9,
    "top_k": 40,
    "repeat_penalty": 1.1
  }
}'
```

Lower the temperature to around 0.2 and run it a few times: the names will vary much less.

## Pitfalls

- **High temperature on factual tasks.** More randomness means more wrong answers. Keep it low for extraction and facts.
- **Expecting temperature 0 to be fully repeatable.** Hosted models can still vary slightly because of how requests are batched and computed.
- **Tuning everything at once.** Change one setting at a time and measure.
- **Sending them where they're rejected.** Libraries and old code may send `temperature` by default; on current Claude models that request fails. Remove them from the request or the library's configuration.

## Self-check

1. What does lowering the temperature do to the probabilities?
2. How does top-p differ from top-k when the model is very unsure?
3. In the worked example, which tokens remain with top-p = 0.9?
4. Why might you see no `temperature` setting at all when calling a modern hosted model?

<details>
<summary>Answers</summary>

1. It makes the likely tokens even more likely and the unlikely ones even less likely, so output becomes more predictable.
2. Top-k always keeps exactly *k* tokens. Top-p keeps as many as needed to reach probability *p*, so when the model is unsure (probabilities spread out) it keeps more tokens, and when it's confident it keeps fewer.
3. mat (0.50) + sofa (0.75) + floor (0.90) reaches 0.9, so mat, sofa and floor.
4. Many hosted models, especially reasoning models, don't accept sampling settings. Claude's current models return an error if you send them; you steer output through the prompt and settings like `effort` instead.

</details>

## Related

- [Large language models](large-language-models.md): where the probabilities come from.
- [Tokens](tokens.md): what is being chosen at each step.
- [Training and inference](training-and-inference.md): sampling happens during inference, at every output token.
- [Transformers](transformers.md): the network design that reads the tokens and predicts the next one.

## References

- [Generation strategies (Hugging Face)](https://huggingface.co/docs/transformers/generation_strategies): greedy decoding, sampling and their settings in Transformers.
- [How to generate text (Hugging Face blog)](https://huggingface.co/blog/how-to-generate): a walk-through of greedy, beam, top-k and top-p sampling with examples.
- [The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751): the paper that introduced top-p (nucleus) sampling.
- [CTRL: A Conditional Transformer Language Model](https://arxiv.org/abs/1909.05858): introduced the repetition penalty.
- [Ollama Modelfile reference](https://docs.ollama.com/modelfile): Ollama's sampling options and their defaults.
- [Migrating to Claude API version 2026-10-21](https://platform.claude.com/docs/en/api/migration-2026-10-21): the removal of `temperature`, `top_p` and `top_k`.
- [Effort (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/effort): the setting that controls how much a Claude model thinks.
