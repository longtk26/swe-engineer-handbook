---
title: Large language models
track: ai
section: 02-how-llms-work
group: Common Terminology
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Large language models

> **TL;DR:** A large language model (LLM) is a neural network trained on a huge amount of text to predict the next token. Repeating that one prediction, token after token, lets it answer questions, write code, summarise and translate. What it knows comes from its training data; what it knows about your task must be in its context window, because it remembers nothing between requests.

## Why it matters

LLMs are the engine under almost every feature in this track. Their strengths decide what you can build, and their weaknesses (made-up facts, no memory, varying output) decide how much engineering you need around them.

## How it works

1. **Split the text into tokens.** The input is broken into small pieces: words, parts of words, punctuation ([Tokens](tokens.md)).
2. **Turn tokens into numbers.** Each token becomes a vector, a long list of numbers the network can work with.
3. **Let tokens look at each other.** The network is a *transformer*. Its *attention* layers let each token take information from the tokens before it, so "bank" means something different in "river bank" and "bank account".
4. **Score every possible next token.** The last layer gives a score to every token in the vocabulary. The scores become probabilities.
5. **Pick one.** One token is chosen from those probabilities ([Sampling parameters](sampling-parameters.md)).
6. **Repeat.** The chosen token is added to the input and the model runs again. Generating text one token at a time like this is called *autoregressive* generation.
7. **Stop** when the model produces a special end token or reaches the output limit.

The diagram in the [section overview](README.md) shows this loop.

### Key terms

| Term | Meaning |
|---|---|
| Parameters (weights) | The numbers learned during training. Large models have billions of them. |
| Transformer | The network design almost all LLMs use, introduced in the 2017 paper *Attention Is All You Need*. |
| Base model | A model straight after pre-training. It continues text well but doesn't follow instructions reliably. |
| Instruct or chat model | A base model trained further to follow instructions and hold a conversation. This is what APIs serve. |
| Reasoning model | A model trained to write out intermediate reasoning ("thinking") before its answer, which helps on hard problems at the cost of more tokens and time. |
| Multimodal model | A model that also accepts images, audio or video, not only text. |
| Knowledge cutoff | The date its training data ends. It knows nothing after that unless you give it the information. |

### What LLMs are good and bad at

| Good at | Weak at |
|---|---|
| Summarising, rewriting, translating | Facts after the knowledge cutoff |
| Classifying and extracting from messy text | Being reliably right about facts: it can make things up (*hallucinate*) |
| Writing and explaining code | Exact arithmetic on long numbers, without a tool |
| Answering from text you provide | Counting letters or characters, because it sees tokens, not letters |
| Following detailed instructions | Remembering earlier conversations: each request starts fresh |
| Reasoning through a problem step by step | Giving exactly the same answer every time |

## In practice

An LLM is called through an API. It is **stateless**: to continue a conversation, your app sends the whole conversation again, including the model's earlier replies.

```python
from anthropic import Anthropic

client = Anthropic()

history = [
    {"role": "user", "content": "My name is Sam. What's a good first Python project?"},
    {"role": "assistant", "content": "A to-do list app in the terminal is a good start..."},
    {"role": "user", "content": "What was my name again?"},  # only answerable because the history is sent
]

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    messages=history,
)
for block in response.content:
    if block.type == "text":
        print(block.text)
```

If you send only the last message, the model has no way to know the name. Chat apps that seem to "remember" are resending, summarising or retrieving the history for you.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Treating output as fact.** An LLM produces likely text, not checked truth. Give it sources and ask for citations when facts matter.
- **Assuming it remembers.** Nothing carries over between requests unless your app sends it.
- **Expecting the same answer twice.** Even with the same input, output can differ. Design and test for that.
- **Asking it to do maths in its head.** Give it a calculator or code tool instead.

## Self-check

1. In one sentence, what is an LLM trained to do?
2. Why can an LLM struggle to count the letters in "strawberry"?
3. What does it mean that an LLM is stateless, and what does a chat app do about it?
4. What is the difference between a base model and an instruct model?

<details>
<summary>Answers</summary>

1. To predict the next token given the tokens before it.
2. It doesn't see letters; it sees tokens. "strawberry" may be split into pieces like "st", "raw", "berry", so the individual letters aren't directly visible to it.
3. It keeps nothing between requests. The app resends the conversation (or a summary of it) with each new request.
4. A base model has only been pre-trained to continue text. An instruct model has been trained further to follow instructions and chat, which is what you use through an API.

</details>

## Related

- [Tokens](tokens.md): what the model actually reads and writes.
- [Context and the context window](context-window.md): the limit on what the model can see.
- [Sampling parameters](sampling-parameters.md): how the next token is picked.
- [Training and inference](training-and-inference.md): how the model is made and how it's used.
- [Fine-tuning](fine-tuning.md): training an existing LLM further on your own examples.
- [Common terminology](common-terminology.md): short definitions of related terms.
- [What is an AI engineer](../01-introduction/what-is-an-ai-engineer.md): the role that builds on LLMs.
- [Impact on product development](../01-introduction/impact-on-product-development.md): what LLM behaviour means for products.

## References

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762): the 2017 paper that introduced the transformer.
- [Large Language Models explained briefly](https://www.3blue1brown.com/lessons/mini-llm): a short visual explanation by 3Blue1Brown.
- [Intro to Large Language Models](https://www.youtube.com/watch?v=zjkBMFhNj_g): Andrej Karpathy's one-hour talk for a general audience.
- [Hugging Face LLM Course](https://huggingface.co/learn/llm-course/chapter1/1): a free hands-on course on transformers and LLMs.
