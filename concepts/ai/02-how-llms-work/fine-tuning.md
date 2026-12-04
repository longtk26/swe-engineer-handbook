---
title: Fine-tuning
track: ai
section: 02-how-llms-work
group: Common Terminology
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Fine-tuning

> **TL;DR:** Fine-tuning continues training a pre-trained model on your own examples, so it changes the model's weights. It's good for teaching a consistent behaviour, format or narrow skill, and for getting a smaller, cheaper model to do one job well. It's a poor way to add facts that change: use RAG for that.

## Why it matters

When a model doesn't do what you want, there are three main fixes: a better prompt, better context (RAG), or fine-tuning. Fine-tuning is the most expensive to build and maintain, so knowing when it's actually the right choice saves weeks of work.

## How it works

1. **Collect examples.** Pairs of input and ideal output, usually from hundreds to a few thousand. Quality matters far more than quantity.
2. **Hold some back.** Keep a validation set the model never trains on, and an evaluation set to compare against.
3. **Train.** Two main approaches:
   - *Full fine-tuning* updates all the weights. It needs a lot of GPU memory.
   - *Parameter-efficient fine-tuning (PEFT)* freezes the original weights and trains a small add-on. **LoRA** trains small extra matrices next to the original weights; **QLoRA** does the same on a compressed (quantised) model to need even less memory.
4. **Evaluate.** Compare the fine-tuned model with the original model plus your best prompt. If it isn't clearly better on your evaluation set, don't ship it.
5. **Deploy.** Use the provider's endpoint for your tuned model, or serve the model (or base model plus adapter) yourself.

### Kinds of fine-tuning

| Kind | Trains on | Used for |
|---|---|---|
| Supervised fine-tuning (SFT) | Input and ideal output pairs | Format, style, a narrow task |
| Preference tuning (e.g. DPO) | Pairs of a better and a worse answer | Tone, helpfulness, avoiding certain answers |
| Reinforcement fine-tuning | Tasks with an automatic grader | Reasoning on tasks where answers can be checked |
| Distillation | Outputs of a larger model | Making a small model imitate a big one on one task (check the provider's terms first) |

### When to fine-tune

![Try prompting first, RAG for missing knowledge, and fine-tuning for behaviour prompts can't fix](diagrams/prompt-rag-or-fine-tune.drawio.svg)

Fine-tuning comes last: most problems are solved by a better prompt or better context.

| Fine-tune when | Don't fine-tune when |
|---|---|
| A good prompt still doesn't give a consistent format or style | The model lacks facts, especially facts that change (use RAG) |
| You need a small, cheap or fast model to match a big one on one task | You haven't tried a well-written prompt with examples yet |
| The instructions are so long they hurt cost or speed on every request | You have only a handful of examples |
| You have hundreds of good examples and an evaluation set | You can't maintain it when the base model changes |

## In practice

Training data is usually a JSONL file: one example per line, in a chat format like this (the exact format depends on the provider or library):

```json
{"messages": [{"role": "system", "content": "Classify the ticket as billing, bug or feature."}, {"role": "user", "content": "I was charged twice this month."}, {"role": "assistant", "content": "billing"}]}
```

Which models you can fine-tune, and how, depends on the provider: some offer fine-tuning through their API, many closed models can't be fine-tuned publicly, and open models can be fine-tuned on your own hardware with libraries such as Hugging Face TRL and PEFT.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Fine-tuning to add knowledge.** The model may pick up some facts, but unreliably, and they go stale. RAG is cheaper and you can update it any time.
- **Too few or messy examples.** The model learns your mistakes too.
- **No baseline.** Without comparing against the best prompt on the same evaluation set, you don't know if fine-tuning helped.
- **Forgetting.** Training hard on a narrow task can make the model worse at other things (*catastrophic forgetting*).
- **Maintenance.** When a better base model comes out, you have to fine-tune again to use it.

## Self-check

1. What does fine-tuning change that prompting doesn't?
2. A model doesn't know your company's product catalogue, which changes weekly. Fine-tuning or RAG? Why?
3. What is the main advantage of LoRA over full fine-tuning?
4. What should you compare a fine-tuned model against before shipping it?

<details>
<summary>Answers</summary>

1. The model's weights. Prompting only changes the input.
2. RAG. The catalogue changes often; with RAG you update the documents, while a fine-tuned model would need retraining each week and might still get facts wrong.
3. It trains only a small number of extra parameters, so it needs far less GPU memory and time, and the result is a small adapter file.
4. The original model with your best prompt (and context), on the same evaluation set.

</details>

## Related

- [Training and inference](training-and-inference.md): fine-tuning is a small extra round of training.
- [Large language models](large-language-models.md): base models, instruct models and how they're made.
- [AI engineer vs ML engineer](../01-introduction/ai-engineer-vs-ml-engineer.md): fine-tuning is where the two roles overlap.
- [Common terminology](common-terminology.md): fine-tuning next to the other terms of the track.
- RAG vs fine-tuning (section 10, not written yet): a deeper comparison.

## References

- [OpenAI model optimization guide](https://platform.openai.com/docs/guides/fine-tuning): how fine-tuning fits with prompting and evaluation on OpenAI's platform.
- [Hugging Face PEFT](https://huggingface.co/docs/peft/index): the library for LoRA and other parameter-efficient methods.
- [Hugging Face TRL](https://huggingface.co/docs/trl/index): a library for SFT, DPO and reinforcement fine-tuning of open models.
- [LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685): the original LoRA paper.
- [QLoRA: Efficient Finetuning of Quantized LLMs](https://arxiv.org/abs/2305.14314): fine-tuning a compressed model on a single GPU.
