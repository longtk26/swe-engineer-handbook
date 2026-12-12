---
title: Context and the context window
track: ai
section: 01-how-llms-work
group: Core LLM Elements
roadmap: https://roadmap.sh/ai-engineer
status: approved
last_reviewed: 2026-12-04
---

# Context and the context window

> **TL;DR:** The *context* is everything the model sees in one request: instructions, conversation so far, tool definitions, documents, and the output it's writing. The *context window* is the maximum number of tokens all of that can add up to. The model knows nothing outside it, and more context isn't automatically better: quality, speed and cost all suffer as it fills up.

## Why it matters

Every AI feature has to decide what goes into the context. Too little and the model lacks what it needs; too much and it gets slower, more expensive and easier to distract. A lot of AI engineering (RAG, memory, summarising history, agents) is really about managing the context window well.

## How it works

![What fills a context window in a typical request](diagrams/context-window-contents.drawio.svg)

Input and output share the same window, so the room left for the answer shrinks as the input grows.

### What's in the context

| Part | Example |
|---|---|
| System prompt | "You are a support assistant for Acme. Answer only from the provided documents." |
| Tool definitions | Descriptions and parameters of functions the model may call |
| Conversation history | Earlier user messages and model replies |
| Retrieved data | Documents, search results, database rows, tool results |
| The current message | The user's latest question |
| The output | The model's answer (and its thinking, for reasoning models) |

### Key facts

- **Input and output share the window.** On Claude, for example, input, output and thinking tokens all count toward the context window. A separate setting (`max_tokens`) caps how long the output may be.
- **The model is stateless.** Each request carries its own context. In a chat, history is resent every turn, so the context grows with every message until it no longer fits.
- **Sizes vary by model.** Current models range from tens of thousands of tokens to over a million. Check the model's documentation; these numbers change with each release.
- **Long context degrades.** Models use information at the very start and end of a long context better than information in the middle (*lost in the middle*), and accuracy tends to drop as the input grows (*context rot*).
- **Long context costs more and is slower.** You pay for every input token on every request, and a longer input delays the first output token.

## In practice

Common ways to keep context under control:

1. **Keep the stable part short and first.** A concise system prompt and tool list, placed at the start, also lets prompt caching reuse it across requests.
2. **Send only what's relevant.** Retrieve the few documents that matter (RAG) instead of pasting everything.
3. **Trim or summarise history.** Drop old turns or old tool results, or replace them with a summary.
4. **Reserve room for the answer.** Set `max_tokens` and make sure input plus output fits.
5. **Check before sending.** Count tokens for large requests:

```python
from anthropic import Anthropic

client = Anthropic()
count = client.messages.count_tokens(
    model="claude-opus-5-5",
    system=system_prompt,
    messages=history,
)
if count.input_tokens > INPUT_BUDGET:
    history = summarise_old_turns(history)  # your own trimming or summarising step
```

## Pitfalls

- **Stuffing everything in.** A bigger window doesn't mean the model uses all of it well. Curate.
- **Forgetting the output needs room.** A request whose input nearly fills the window leaves no space for a full answer.
- **Burying key instructions.** Important rules lost in the middle of a long context are followed less reliably.
- **Assuming memory across sessions.** If your app doesn't send it, the model hasn't seen it.
- **Ignoring cost growth in long chats.** Each turn resends everything before it, so cost per turn keeps rising.

## Self-check

1. Name four kinds of content that take up space in a context window.
2. Why does a long chat get slower and more expensive over time?
3. What is "lost in the middle", and what does it mean for where you put important information?
4. Your input is 190,000 tokens and the model's window is 200,000. What's the problem?

<details>
<summary>Answers</summary>

1. Any four of: system prompt, tool definitions, conversation history, retrieved documents or tool results, the current message, the output (and thinking).
2. The whole history is resent with every new message, so each request has more input tokens to pay for and process.
3. Models tend to use information at the start and end of a long context better than in the middle. Put key instructions and the most relevant data near the start or end, and keep the context focused.
4. Only 10,000 tokens are left for the output (and thinking), which may cut the answer short. Reduce the input or use a model with a larger window.

</details>

## Related

- [Tokens](tokens.md): the unit the window is measured in.
- [Large language models](large-language-models.md): why the model is stateless.
- [Training and inference](training-and-inference.md): why long inputs delay the first token.
- [Common terminology](common-terminology.md): context engineering, RAG and agents, which all manage the context window.
- [Transformers](transformers.md): the network design that reads the tokens and predicts the next one.
- [Context compaction](../03-context-engineering/context-compaction.md): pruning stale tool outputs and summarising older turns to keep long sessions inside the window.
- [Building an agent by hand](../10-ai-agents/building-an-agent-by-hand.md): how an agent loop manages growing context, tool outputs and compaction.
- [Multi-agent systems](../10-ai-agents/multi-agent-systems.md): isolating noisy sub-tasks in separate context windows so the lead agent stays focused.
- [What is MCP](../11-model-context-protocol/what-is-mcp.md): how connecting MCP servers adds tool schemas and tool outputs into the context window.
- [Prompt injection](../12-ai-safety-and-ethics/prompt-injection.md): why sharing one context window between instructions and untrusted data creates prompt-injection risks.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): measuring how growing multi-turn context drives TTFT, prompt-cache hit rates and quadratic input token costs.

## References

- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows): how input, output and thinking tokens share the window.
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172): the study showing information in the middle is used less well.
- [Context Rot (Chroma research)](https://research.trychroma.com/context-rot): measurements of how performance drops as input length grows.
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): treating context as a limited resource.
