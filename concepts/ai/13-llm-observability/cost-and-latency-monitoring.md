---
title: Cost and latency monitoring
track: ai
section: 13-llm-observability
group: LLM Observability
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# Cost and latency monitoring

> **TL;DR:** LLM monitoring tracks what HTTP metrics miss: latency split into **TTFT** (time to first token), **TPOT** (time per output token) and **ITL** (gap between tokens), and tokens split into uncached input, cache writes, cache reads, output and reasoning. Attribute spend and time per task, alert on cache-hit drops and runaway loops, and judge every change by **cost per solved task**, not cost per token.

## The problem

A coding agent ships on Monday. On Tuesday the bill has doubled, and the dashboard shows nothing wrong: request rate is flat, error rate is 0%, p50 duration is the same.

Two `200 OK` calls to the same endpoint can differ by 5,000× in cost ($0.0005 vs $2.50). The cause can be a prompt cache that stopped hitting, a model that now thinks for 10,000 hidden tokens, or an agent stuck in a 40-turn retry loop.

Latency hides the same way. A 6-second reply whose first token arrives in 350 ms feels fast. A 6-second reply that stays blank for 5.5 seconds feels broken.

![Two 200 OK calls with very different cost and feel look identical on an HTTP dashboard](diagrams/blind-dashboard.drawio.svg)

**In short:** request rate, errors and total duration cannot tell a $0.0005 call from a $2.50 call.

*How do we measure LLM cost and latency finely enough to find the cause of a spike in minutes?*

## How it works

![Telemetry pipeline: wrap the call, normalise tokens, price them, then emit metrics, traces and usage events](diagrams/llm-telemetry-pipeline.drawio.svg)

**In short:** wrap every model call once, normalise its usage into one shape, price it, and send the same facts to three places: metrics for alerts, traces for debugging, events for billing.

1. The wrapper times the streamed call with a monotonic clock.
2. It reads the provider's usage and normalises it into five token buckets.
3. It computes `cost_usd` and stamps the `pricing_version`.
4. It emits metrics, spans and one usage event per turn.
5. Alerts watch cost, cache hits and tail latency.

### Latency: one number is not enough

*Problem: total duration cannot tell a slow start from a slow stream.* [Inference](../01-how-llms-work/training-and-inference.md) has two phases. **Prefill** reads all input at once. **Decode** writes output one token at a time.

![A streamed call: queue and prefill until the first token, then decode with a gap between tokens](diagrams/streaming-latency-timeline.drawio.svg)

**In short:** TTFT measures the wait before anything appears; TPOT and ITL measure how the stream feels after that.

| Metric | Measures | Driven by |
|---|---|---|
| **TTFT** | Request sent → first token | Queue wait + prefill of *uncached* input |
| **TPOT** | `(E2E − TTFT) / (output tokens − 1)` | Decode speed, model size, batch load |
| **ITL** | Gap between two consecutive tokens | Stutters that the TPOT average hides |
| **E2E** | Request sent → last token | TTFT + TPOT × output length |
| **Time to first visible token** | Request sent → first non-reasoning token | TTFT + hidden thinking time |

Three reporting rules:

- **Use percentiles.** p50 TTFT of 600 ms with p99 of 9 s means cold caches or queueing. Averages hide it.
- **Split by outcome.** Fast `429` and `400` errors return in 50 ms and make the healthy requests look better than they are.
- **Slice by model, provider and cache hit versus miss.**

### Tokens: five buckets, five prices

*Problem: "tokens used" is one number, but the bill has five rates.* Count each [token](../01-how-llms-work/tokens.md) bucket separately.

| Bucket | Typical price vs base input |
|---|---|
| Uncached input | 1× |
| Cache write | about 1.25×–2× where providers charge for it |
| Cache read | about 0.1×–0.5× |
| Visible output | about 3×–5× |
| Reasoning | Same as output, and billed even when hidden |

Three traps corrupt cost dashboards:

- **Schemas differ.** Anthropic's `input_tokens` counts only *uncached* input. OpenAI's `input_tokens` is the *total*, and `cached_tokens` is a subset. Normalise at the client wrapper.
- **Aborted streams.** Usage often arrives in the last chunk only. If the user cancels, you still paid, so estimate from a local tokenizer and flag `estimated`.
- **Price tiers.** Long-context, batch and priority tiers change the rate. Record the tier on every event.

### Prompt cache: the biggest cost lever

*Problem: the model is stateless, so every turn resends the whole history.* With prefix `P` and `Δ` new tokens per turn, `N` turns send `N·P + N(N−1)/2 · Δ` input tokens.

Example: 20 turns, `P` = 10,000, `Δ` = 2,000 gives 580,000 input tokens. With a healthy cache, most of them bill at the cache-read rate and skip prefill. With a broken cache, you pay full price and TTFT grows with every turn.

Watch three signals per agent and prompt version:

- **Cache-hit ratio** = `cache_read / total_input`. A drop from 85% to 10% after a deploy usually means a timestamp in the system prompt, reordered tool schemas, or history trimmed every turn.
- **Write-to-read ratio.** Many writes and few reads means the TTL expires between turns.
- **TTFT on hits versus misses.** It confirms the cache is saving time.

### Agents: time and money add up differently

*Problem: an agent task is 15–50 model calls plus tools, so one call's numbers say little.* Split each task trace into four buckets:

1. **Model time:** prefill plus decode, summed over sequential turns.
2. **Tool time:** shell, tests and [MCP](../11-model-context-protocol/what-is-mcp.md) calls. Parallel read-only tools cost the `max`, not the sum.
3. **Harness overhead:** token counting and [compaction](../03-context-engineering/context-compaction.md). Record **human approval waits** separately so a slow click does not break your SLO.
4. **Retry wait:** backoff after `429` and `5xx`.

In [multi-agent systems](../10-ai-agents/multi-agent-systems.md), wall-clock time follows the slowest worker, but cost is the **sum of every worker**.

### Unit economics: cost per solved task

*Problem: a cheaper model can raise the bill.* Cost per call and per token ignore retries and failures. Use `total spend / tasks that pass`, and always read it next to [eval](../14-llm-evaluations/deterministic-evals.md) pass rate.

### Where the data goes

*Problem: one store cannot serve alerts, debugging and invoices.*

| Signal | Use | Rule |
|---|---|---|
| **Metrics** (OTel / Prometheus) | Alerts, SLOs | Low-cardinality labels only: `model`, `provider`, `feature`, `status`, `cache_hit` |
| **Traces** | Find the slow step | One root span per task, a child per LLM call, tool and sub-agent |
| **Usage events** (ClickHouse, BigQuery, Postgres) | Spend per tenant and session | Raw tokens, `cost_usd`, `pricing_version`, `tenant_id`, `session_id` |

Store raw tokens *and* versioned cost. Prices change, so raw tokens let you reprice, and the version keeps old invoices exact. Put `session_id` or `tenant_id` on a metric and the time series explode.

### Self-hosted models

*Problem: on your own GPUs you pay per hour, not per token.* Cost per 1M tokens is hourly cluster cost divided by useful tokens per hour, so an idle GPU makes every token expensive. Watch these signals:

- **Queue depth and wait:** a rising queue shows up as a TTFT spike.
- **KV-cache use and preemptions:** near 100%, requests get evicted and recomputed, so ITL spikes.
- **Goodput:** requests per second that meet both TTFT and ITL targets, not raw tokens per second.

## In practice

Normalise usage and price it in one place:

```python
def normalize(provider: str, raw: dict) -> dict:
    if provider == "anthropic":   # input_tokens excludes cached tokens
        return {"in": raw["input_tokens"],
                "write": raw.get("cache_creation_input_tokens", 0),
                "read": raw.get("cache_read_input_tokens", 0),
                "out": raw["output_tokens"]}
    cached = raw["input_tokens_details"]["cached_tokens"]  # subset of input_tokens
    return {"in": raw["input_tokens"] - cached, "write": 0,
            "read": cached, "out": raw["output_tokens"]}  # reasoning is inside out

def cost_usd(u: dict, p: dict) -> float:   # p = USD per 1M tokens
    return (u["in"] * p["in"] + u["write"] * p["write"]
            + u["read"] * p["read"] + u["out"] * p["out"]) / 1_000_000
```

Time the stream with `time.perf_counter()`, which never jumps backward like `time.time()`.

| Area | Common default |
|---|---|
| Latency | TTFT, TPOT, ITL and E2E at p50, p95 and p99, split by model and outcome |
| Cache alert | 1-hour hit ratio more than 15–20 points below baseline |
| Session caps | Hard `max_turns`, `max_cost_usd` and timeout, plus a wrap-up nudge at about 80% |
| Spend alert | Hourly spend above 2× baseline, plus per-tenant daily quotas |
| Offline jobs | Batch API on its own budget tag, about 50% cheaper |

## Pitfalls

- **Averages only.** They hide p99 stalls and mid-stream freezes.
- **Mixing provider usage schemas.** Double-counted or negative cached tokens give wrong dashboards.
- **Ignoring reasoning tokens.** The bill looks higher than the visible text explains.
- **No cache-hit alert.** A prefix bug returns `200 OK` while input spend jumps 5–10×.
- **Counting human approval as latency.** It ruins agent SLOs.
- **High-cardinality metric labels.** Use traces and usage events for per-tenant and per-session views.

## Self-check

1. What are TTFT, TPOT and ITL, and why can a stream have good TPOT but still feel stuttery?
2. Daily spend triples while traffic is flat. What do you check first?
3. A call has 20,000 input tokens, 16,000 of them cached, at $3 per 1M base and $0.30 per 1M for cache reads. What does it cost, and what breaks if you read OpenAI usage as Anthropic usage?
4. Model A costs $0.20 per task and passes 80%. Model B costs $0.14 and passes 50%. Which is cheaper?
5. A teammate labels a Prometheus counter with `tenant_id` and `session_id`. What breaks, and what is the fix?

<details>
<summary>Answers</summary>

1. TTFT is request to first token, driven by queue and prefill. TPOT is the average decode time per token. ITL is each single gap, so a 2-second freeze mid-stream hides in a healthy TPOT average but shows in p99 ITL.
2. Slice spend by token bucket. A cache-hit drop points to a changed prompt prefix. Rising output or reasoning tokens point to a model or effort change. More turns per task points to a stuck loop or sub-agent over-spawning.
3. `(4,000 × $3 + 16,000 × $0.30) / 1M = $0.0168`. Treating OpenAI's total as Anthropic's uncached count charges the 16,000 cached tokens twice. The reverse gives a negative uncached count.
4. A costs $0.20 / 0.80 = $0.25 per solved task. B costs $0.14 / 0.50 = $0.28. B is more expensive per solved task and worse for users.
5. Every new session creates new time series, and the metrics store runs out of memory. Keep metrics low-cardinality and put tenant and session attribution in usage events.

</details>

## Related

- [Observability: instrumentation, monitoring and telemetry](../../backend/18-building-for-scale/observability.md): logs, metrics, traces, cardinality, OpenTelemetry and SLO burn-rate alerts that LLM monitoring builds on.
- [Tokens](../01-how-llms-work/tokens.md): the unit of LLM billing, context limits and pre-flight token counting.
- [Training and inference](../01-how-llms-work/training-and-inference.md): prefill vs decode, KV cache, and why output tokens are slower and cost more than input tokens.
- [Context and the context window](../01-how-llms-work/context-window.md): why stateless multi-turn sessions resend history and drive up prefill latency and input spend.
- [Context compaction](../03-context-engineering/context-compaction.md): batching history compression with high/low water marks to cap token spend without breaking prompt caching.
- [Building an agent by hand](../10-ai-agents/building-an-agent-by-hand.md): turn, token and cost budgets, prefix stability and structured turn logs inside the harness loop.
- [Multi-agent systems](../10-ai-agents/multi-agent-systems.md): token amplification, shared tree-wide budgets and critical-path latency across parallel sub-agents.
- [What is MCP](../11-model-context-protocol/what-is-mcp.md): tool-schema token overhead, `tools/list_changed` cache invalidation and remote tool latency.
- [Deterministic evals](../14-llm-evaluations/deterministic-evals.md): pairing budget checks with pass rate to measure cost per solved task.
- [Throttling and rate limiting](../../backend/18-building-for-scale/throttling-and-rate-limiting.md): token buckets, concurrency caps, `429` handling and jittered retries for provider quotas.
- Prompt caching (section 02, not written yet): prefix KV caching and cache breakpoints across providers.
- Streaming responses (section 02, not written yet): Server-Sent Events and incremental token delivery that enable TTFT and ITL measurement.
- Tracing and logging (this section, not written yet): span trees and prompt/tool logging across multi-turn agent runs.
- Production monitoring (this section, not written yet): dashboards, drift signals and ongoing quality monitoring.
- Observability tools compared (this section, not written yet): LangSmith, Langfuse, Helicone and Arize AI side by side.

## References

- [OpenTelemetry Concepts](https://opentelemetry.io/docs/concepts/) and [OpenTelemetry Metrics](https://opentelemetry.io/docs/concepts/signals/metrics/): vendor-neutral traces, metrics, histograms and context propagation.
- [Prometheus Metric Types](https://prometheus.io/docs/concepts/metric_types) and [Instrumentation Best Practices](https://prometheus.io/docs/practices/instrumentation): counters, histograms vs summaries, base units and avoiding high-cardinality metric labels.
- [Claude token counting (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/token-counting): pre-flight token counting with the target model's tokenizer.
- [Context windows (Claude docs)](https://platform.claude.com/docs/en/build-with-claude/context-windows): how input, output and thinking tokens share the context and token budget.
- [Unrolling the Codex agent loop (OpenAI)](https://openai.com/index/unrolling-the-codex-agent-loop/): how a production coding-agent harness protects prefix prompt caching across multi-turn sessions and compaction boundaries.
- [Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): bounding token growth with tool-result clearing, structured compaction and sub-agent isolation.
- [How we built our multi-agent research system (Anthropic)](https://www.anthropic.com/engineering/multi-agent-research-system): empirical multi-agent token economics, effort-scaling rules and latency vs spend trade-offs.
- [Efficient Memory Management for LLM Serving with PagedAttention](https://arxiv.org/abs/2309.06180): KV-cache memory management, batching and serving throughput/latency fundamentals in vLLM.
