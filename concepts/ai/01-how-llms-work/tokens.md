---
title: Tokens
track: ai
section: 01-how-llms-work
group: Core LLM Elements
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-04
---

# Tokens

> **TL;DR:** Tokens are the pieces of text a model reads and writes: often a whole word, part of a word, or a punctuation mark. Everything about using a model is measured in tokens: the context window, the output limit, speed and price. Each model family has its own tokenizer, so the same text can be a different number of tokens on different models.

## Why it matters

- **Cost.** APIs charge per million input tokens and per million output tokens.
- **Limits.** The context window and the maximum output are counted in tokens.
- **Speed.** Output is written one token at a time, so more tokens means a longer wait.
- **Odd behaviour.** Many strange mistakes (miscounting letters, slips in arithmetic on long numbers) come from the model seeing tokens instead of characters.

## How it works

1. A **tokenizer** splits text into pieces from a fixed vocabulary, typically tens of thousands to a few hundred thousand entries.
2. Most tokenizers use a *subword* method such as **byte-pair encoding (BPE)**: common words become a single token, and rare words are split into smaller, common pieces. This way any text, even made-up words, can be written with the vocabulary.
3. Each token maps to a number (its ID). The model only ever sees these IDs.
4. On the way out, the IDs the model produces are turned back into text.

### What it looks like

Here is real output from OpenAI's `o200k_base` tokenizer (used by recent OpenAI models). Spaces belong to the token that follows them:

| Text | Characters | Tokens | Pieces |
|---|---|---|---|
| `Tokenization is surprisingly unintuitive.` | 41 | 7 | `Token` `ization` ` is` ` surprisingly` ` unint` `uitive` `.` |
| `strawberry` | 10 | 3 | `st` `raw` `berry` |
| `1234567890` | 10 | 4 | `123` `456` `789` `0` |
| `Hello, how are you?` | 19 | 6 | `Hello` `,` ` how` ` are` ` you` `?` |
| `Xin chào, bạn khỏe không?` (the same in Vietnamese) | 25 | 8 | `Xin` ` ch` `ào` `,` ` bạn` ` khỏe` ` không` `?` |

Other models split differently: Claude and Gemini have their own tokenizers and would give other counts for the same text.

### Rules of thumb

- For ordinary English, one token is roughly four characters, or about three quarters of a word. Treat this as a rough estimate only.
- Code, numbers, unusual words and most languages other than English use more tokens for the same meaning.
- For an exact count, use the tokenizer or token-counting endpoint of the model you'll actually call.

## In practice

Count tokens before sending a large request, for example to check it fits the context window or to estimate cost.

For Claude, use the token-counting endpoint (pass the same model you'll use):

```python
from anthropic import Anthropic

client = Anthropic()
count = client.messages.count_tokens(
    model="claude-opus-5-5",
    messages=[{"role": "user", "content": open("report.md").read()}],
)
print(count.input_tokens)
```

For OpenAI models, the `tiktoken` library counts locally:

```python
import tiktoken

enc = tiktoken.get_encoding("o200k_base")
print(len(enc.encode("Tokenization is surprisingly unintuitive.")))  # 7
```

Gemini has its own `countTokens` method. Don't use one provider's tokenizer to estimate another's: `tiktoken` undercounts Claude tokens, for example.

## Pitfalls

- **Using the wrong tokenizer.** Counts differ between model families; estimate with the one you'll call.
- **Forgetting output tokens.** Output is usually priced several times higher than input, and reasoning models also spend tokens on thinking.
- **Assuming one word is one token.** Long or rare words, code and non-English text take more.
- **Asking for character-level work.** Counting letters, reversing strings or exact character limits are hard for a model that sees tokens; use code for those.

## Self-check

1. Why might a model miscount the letter "r" in "strawberry"?
2. Why does the same paragraph cost a different number of tokens on two different models?
3. Your text is 8,000 English words. Roughly how many tokens is that, and how would you get the exact number?

<details>
<summary>Answers</summary>

1. It sees tokens like `st`, `raw`, `berry`, not individual letters, so the letters aren't directly visible to it.
2. Each model family has its own tokenizer and vocabulary, so the text is split into different pieces.
3. About 10,000 to 11,000 tokens (8,000 ÷ 0.75 ≈ 10,700). For the exact number, use the token counter of the model you'll call, such as Claude's `count_tokens` endpoint.

</details>

## Related

- [Large language models](large-language-models.md): tokens are the model's input and output.
- [Context and the context window](context-window.md): the limit, measured in tokens.
- [Sampling parameters](sampling-parameters.md): how the next token is chosen.
- [Training and inference](training-and-inference.md): why output tokens are slower and pricier than input tokens.
- [Common terminology](common-terminology.md): short definitions of related terms.
- [Transformers](transformers.md): the network design that reads the tokens and predicts the next one.
- [Context compaction](../03-context-engineering/context-compaction.md): managing token budgets in long-running sessions through pruning and summarisation.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): tracking uncached, cached, output and reasoning token buckets to measure and control LLM spend.

## References

- [Tokenization algorithms (Hugging Face)](https://huggingface.co/docs/transformers/tokenizer_summary): BPE, WordPiece and SentencePiece explained.
- [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909): the paper that brought BPE to language models.
- [tiktoken](https://github.com/openai/tiktoken): OpenAI's tokenizer library.
- [OpenAI tokenizer](https://platform.openai.com/tokenizer): an interactive page to see how text is split.
- [Claude token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting): counting tokens for Claude models.
- [Gemini: understand and count tokens](https://ai.google.dev/gemini-api/docs/tokens): tokens in the Gemini API.
