---
title: Transformers
track: ai
section: 01-how-llms-work
group: Core LLM Elements
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-04
---

# Transformers

> **TL;DR:** The transformer is the neural network design behind almost every LLM. It turns each token into a vector, then passes all the vectors through a stack of identical blocks: in each block, *attention* lets every token take information from the tokens before it, and a feed-forward layer then works on each token alone. The output for the last token becomes a probability for every possible next token.

## Why it matters

You never build a transformer as an AI engineer, but its design explains limits you deal with every day: why long prompts cost more and run slower, why the first token of an answer takes longest, why prompt caching is cheap, and why a model can link a word to something said many paragraphs earlier.

Older language models (recurrent networks) read text one word at a time, which made training slow. A transformer looks at all the tokens of a training example at once, so training spreads across thousands of GPUs. That is what made today's large models possible.

## How it works

![The transformer as a stack: tokens become vectors, pass through repeated attention and feed-forward blocks, and come out as probabilities for the next token](diagrams/transformer-stack.drawio.svg)

Notice that only the middle part repeats: a large model stacks dozens of the same block, and each one refines every token's vector a little more.

1. **Embedding.** Each [token](tokens.md) is looked up in a table and becomes a vector: a list of thousands of numbers that the rest of the network works with.
2. **Position.** Attention on its own doesn't know word order ("dog bites man" and "man bites dog" would look the same), so information about each token's position is added to its vector.
3. **Masked self-attention.** Each token asks, in effect, "which earlier tokens matter to me?" It scores every token before it, then takes a weighted mix of their information. This is how "it" in "The cat sat on the mat because it was tired" picks up information from "cat". *Masked* means a token can only look backwards: when the model writes text, the later tokens don't exist yet.
4. **Many heads at once.** Attention runs as several *heads* side by side. Each head scores the earlier tokens in its own way, so one can follow grammar while another follows who "it" refers to.
5. **Feed-forward network.** Each token's vector then goes through a small network of its own, with no mixing between tokens. Most of a model's parameters sit in these layers.
6. **Repeat the block.** Steps 3 to 5 make one block. Each block adds its result to the token vectors and passes them up to the next.
7. **Output.** The final vector of the last token is turned into a score for every token in the vocabulary, and the scores into probabilities. One token is picked ([Sampling parameters](sampling-parameters.md)), added to the input, and the whole stack runs again.

### Attention in a little more detail

| Part | What it is | Plain meaning |
|---|---|---|
| Query | A vector each token makes from its own state | "What am I looking for?" |
| Key | A vector each earlier token offers | "What do I contain?" |
| Value | The information each earlier token passes on | "What I give you if you pick me" |
| Score | Query compared with each key, turned into weights that add up to 1 | How much attention each earlier token gets |

The token's new vector is the weighted sum of the values. Nothing here is hand-written: the model learns how to make queries, keys and values during [training](training-and-inference.md).

### Three kinds of transformer

The original 2017 transformer was built for translation and had two halves: an *encoder* that reads the source sentence and a *decoder* that writes the translation. Models now use one half or both:

| Kind | Sees | Good for | Examples |
|---|---|---|---|
| Decoder-only | Only earlier tokens (masked) | Generating text: chat, code, agents. This is what "LLM" usually means | GPT models, Llama, Gemma |
| Encoder-only | The whole input in both directions | Understanding text: classification, search, embeddings | BERT, ModernBERT |
| Encoder-decoder | Encoder reads the input, decoder writes the output | Turning one text into another: translation, summarising | T5, BART |

### What the design means for you

| Effect | Why it happens | What you see |
|---|---|---|
| Long prompts cost more than their length suggests | Each token attends to every token before it, so the work grows faster than the context | Slower responses and higher bills on long contexts; context window limits |
| The first token is the slowest | The model must first process the whole prompt (*prefill*); after that, each new token is one pass | "Time to first token" in latency metrics |
| Prompt caching is cheap | The keys and values of earlier tokens are kept (the *KV cache*), so a repeated prompt start needn't be processed again | Discounted cached input tokens from model providers |
| Output is written one token at a time | Generation is a loop over the whole stack, once per new token | Streaming responses; output tokens cost more than input tokens |

## In practice

Model APIs hide the transformer, but open models publish their shape. With the Hugging Face `transformers` library you can read it without downloading the weights:

```python
from transformers import AutoConfig

config = AutoConfig.from_pretrained("gpt2")  # GPT-2 small, a decoder-only transformer from 2019
print(config.n_layer)     # 12 blocks
print(config.n_head)      # 12 attention heads per block
print(config.n_embd)      # 768 numbers per token vector
print(config.vocab_size)  # 50257 tokens in the vocabulary
```

Today's large models follow the same plan with far bigger numbers: more blocks, more heads, longer vectors, and larger vocabularies.

## Pitfalls

- **Reading attention as an explanation.** Attention weights show where information moved, not why the model gave an answer. Don't use them as proof of the model's reasoning.
- **Treating context as free.** Every extra token makes each later token more work. Send what the task needs, not everything you have ([Context and the context window](context-window.md)).
- **Mixing up the names.** "Transformer" is the network design; Hugging Face `transformers` is a Python library for running such models.
- **Using a decoder model for embeddings by default.** For search and similarity, embedding models (often encoder-based) are smaller, faster and built for the job.

## Self-check

1. What does attention let a token do, and what does "masked" add?
2. Why does the transformer need position information?
3. Why is the first token of a response slower than the ones after it?
4. You need to classify support tickets by topic at large volume. Which kind of transformer fits, and why?

<details>
<summary>Answers</summary>

1. It lets a token score the tokens before it and take a weighted mix of their information, so its vector reflects its context. Masked means it can only look at earlier tokens, never later ones, which matches how text is generated.
2. Attention compares tokens with each other but has no sense of order, so without position information "dog bites man" and "man bites dog" would look the same.
3. Before the first token, the model processes the whole prompt (prefill). After that, the keys and values are cached, and each new token needs only one pass for itself.
4. An encoder-only model (or an embedding model with a small classifier on top). It reads the whole ticket in both directions, it is far smaller and cheaper than a chat LLM, and it doesn't need to generate text.

</details>

## Related

- [Large language models](large-language-models.md): what a transformer becomes once it is trained on huge amounts of text.
- [Tokens](tokens.md): the pieces a transformer reads and writes.
- [Context and the context window](context-window.md): why the number of tokens a model sees is limited.
- [Sampling parameters](sampling-parameters.md): how the next token is picked from the transformer's output.
- [Training and inference](training-and-inference.md): how the weights are learned, and how they are used per request.
- [Common terminology](common-terminology.md): short definitions of related terms.

## References

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762): the 2017 paper that introduced the transformer, tested on machine translation.
- [How do Transformers work?](https://huggingface.co/learn/llm-course/chapter1/4): Hugging Face LLM Course chapter on the architecture and its history.
- [Transformer Architectures](https://huggingface.co/learn/llm-course/chapter1/6): encoder-only, decoder-only and encoder-decoder models, with examples.
- [Transformers, the tech behind LLMs](https://www.3blue1brown.com/lessons/gpt): 3Blue1Brown's visual walk through a GPT, from tokens to the next-token probabilities.
- [Attention in transformers, step-by-step](https://www.3blue1brown.com/lessons/attention): queries, keys, values, masking and multiple heads.
- [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/): Jay Alammar's diagram-by-diagram explanation.
- [Transformer Explainer](https://poloclub.github.io/transformer-explainer/): an interactive GPT-2 running in the browser.
