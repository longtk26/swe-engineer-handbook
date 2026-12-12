---
title: What is MCP
track: ai
section: 11-model-context-protocol
group: Core Components
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# What is MCP

> **TL;DR:** The Model Context Protocol (MCP) is an open JSON-RPC 2.0 standard linking AI apps (*hosts*) to external tools, data and prompt templates (*servers*), turning *M × N* connectors into *M + N*. The LLM never speaks MCP: the host adapts server tools into function calling, routes calls via isolated 1:1 clients, and owns permissions and security.

## The problem

Suppose an org runs 4 AI apps (IDE agent, coding CLI, chat app, triage bot) that each need 6 systems (GitHub, Jira, PostgreSQL, Slack, CI, docs). Writing direct connectors means maintaining `4 × 6 = 24` integrations—every new system forces edits across all 4 apps.

![M AI apps wired to N external systems through M x N duplicated connectors](diagrams/mxn-problem.drawio.svg)

**In short:** custom glue scales as *M × N*, duplicating auth, schemas and safety checks in every app.

- **Quadratic drift:** connectors break separately as upstream APIs change.
- **Repeated plumbing:** each app rebuilds auth, retries, schema mapping and output caps.
- **Weak boundaries:** ad-hoc glue often shares credentials or leaks transcript state.

*How do we connect any AI app to any external system through one contract, without losing isolation or control?*

## How it works

![MCP architecture: one host runs isolated 1:1 clients to separate servers while speaking function calling to the LLM](diagrams/mcp-architecture.drawio.svg)

**In short:** build one server per system and one client layer per host (*M + N*); each server sits behind an isolated 1:1 client while the model only talks to the host.

| Role | What it is | Owns |
|---|---|---|
| **Host** | AI app or agent harness (IDE, CLI) | LLM loop, approvals, sandboxing, [context window](../01-how-llms-work/context-window.md) |
| **Client** | Connector inside the host | Dedicated **1:1** session to one server, JSON-RPC routing |
| **Server** | Local process or remote service | Exposes tools, resources and prompts; runs backend calls |

Connecting to GitHub, Jira and PostgreSQL runs **1 host**, **3 clients** and **3 servers**. Because connections are 1:1, a server never sees other servers' traffic, credentials or the full transcript.

### MCP sits behind function calling

*Problem: treating MCP as a replacement for LLM function calling blurs where schemas and approvals live.*

![End-to-end tool call from tools/list discovery through LLM tool_use to host approval, tools/call and tool_result](diagrams/mcp-tool-call-flow.drawio.svg)

**In short:** the model never sees MCP—the host adapts MCP schemas into provider function calling and runs `tools/call` behind the scenes.

1. **Discover:** clients call `tools/list` for names, descriptions and JSON Schemas.
2. **Adapt:** host namespaces tools (`server__tool`) into provider tool schemas.
3. **Decide:** model emits a normal `tool_use` / `function_call` block.
4. **Approve:** host checks policy; denied calls return an error directly.
5. **Dispatch:** the owning 1:1 client sends `tools/call` over JSON-RPC.
6. **Return:** host caps output and appends a `tool_result`.

### Server and client primitives

*Problem: not every capability should be triggered by the model—some belong to the host or user.*

| Server primitive | Triggered by | Methods and example |
|---|---|---|
| **Tools** | **Model** | `tools/list`, `tools/call` — run SQL, open a PR, fetch CI logs |
| **Resources** | **Host / app** | `resources/list`, `resources/read` — read-only URIs (`postgres://schema`) |
| **Prompts** | **User** | `prompts/list`, `prompts/get` — slash commands (`/triage-failure`) |

Three **client primitives** let servers request help while the host keeps control:

- **Roots:** directory URIs bounding where a server may operate.
- **Sampling:** server asks the host for an LLM completion without holding API keys; host controls budget.
- **Elicitation:** server pauses for structured user input or out-of-band sign-in, keeping secrets out of context.

### Data and transport layers

*Problem: local tools need zero-config subprocesses, while shared servers need network auth and scaling.*

- **Data layer (JSON-RPC 2.0):** requests, responses, capability negotiation, `notifications/tools/list_changed` and optional stateless mode.
- **`stdio` (local):** child subprocess exchanging newline-delimited JSON-RPC over `stdin`/`stdout` (logs on `stderr`); auth via local env vars.
- **`Streamable HTTP` (remote):** single HTTP endpoint (`/mcp`) using `POST` and optional SSE streaming; secured with [OAuth 2.0 / 2.1](../../backend/03-authentication/oauth-and-openid-connect.md).

### MCP vs built-in tools, skills and hooks

*Problem: wrapping every local command or rule in an MCP server adds latency, schema tokens and process overhead.*

| Layer | Trigger | Best for |
|---|---|---|
| **Built-in tools** | Model | Fast local edits (`read_file`, `edit_file`, `grep`, sandboxed `shell`) |
| **MCP servers** | Model / host / user | Reusable external integrations (GitHub, Jira, Postgres) across hosts |
| **Skills** | Host / model / user | On-demand playbooks teaching *how* to run a workflow with existing tools |
| **Hooks** | Harness (always) | Deterministic checks the model cannot skip (`gofmt`, command blocks) |

Rule of thumb: **MCP** for external access, **skills** for know-how, **hooks** for enforcement, **built-in tools** for the local loop.

## In practice

A host configures `stdio` (`command`, `args`, `env`) and remote (`url`) servers, then bridges them with deterministic sorting, namespacing, approvals and output caps:

```python
async def build_registry(clients):
    tools, routes = [], {}
    for name in sorted(clients):  # fixed order protects prompt caching
        for t in sorted(await clients[name].list_tools(), key=lambda x: x.name):
            pub = f"{name}__{t.name}"
            routes[pub] = (clients[name], t.name)
            tools.append({"name": pub, "description": t.description, "input_schema": t.inputSchema})
    return tools, routes

async def dispatch(pub, args, routes, approve):
    client, raw = routes[pub]
    if not approve(pub, args): return "Permission denied.", True
    res = await client.call_tool(raw, args)
    return "\n".join(c.text for c in res.content if c.type == "text")[:12_000], bool(res.isError)
```

Three production constraints decide how well MCP scales:

- **Context budget:** ten servers (150–300 tools) burn 30k–60k+ schema tokens per turn and flood context with raw JSON. Scope per workspace, load schemas via *tool search*, or call tools inside sandboxed code ("code mode") that filters results locally.
- **Prompt caching:** editing `tools` on `notifications/tools/list_changed` busts prefix caching for all remaining turns. Pin sorted tools until a session or [context compaction](../03-context-engineering/context-compaction.md) boundary, or keep a static tool-search prefix.
- **Host security:** untrusted metadata or outputs carry [prompt injection](../12-ai-safety-and-ethics/prompt-injection.md) (*tool poisoning*) or mutate after consent (*rug pulls*); treat `readOnlyHint` as advisory, never proof. Remote servers use OAuth 2.1 with RFC 9728 metadata, RFC 8707 audience-bound tokens (`resource`) and no token passthrough; sandbox local `stdio` servers with minimal env vars.

## Pitfalls

- **Confusing MCP with function calling:** the model emits `tool_use` blocks; only the host speaks MCP.
- **Attaching every server upfront:** hundreds of schemas bloat tokens, latency and tool errors.
- **Mutating `tools` on `tools/list_changed`:** mid-session edits break prefix prompt caching.
- **Logging to `stdout` in `stdio` servers:** stray prints corrupt JSON-RPC framing; log to `stderr`.
- **Auto-approving from `readOnlyHint`:** hints are self-reported; pin versions and enforce consent in host code.
- **Leaking secrets or raw payloads:** keep tokens in the host/server layer and cap outputs.

## Self-check

1. An agent connects to GitHub, Jira and PostgreSQL. How many hosts, clients and servers run, and why isolate 1:1?
2. Does MCP replace function calling? Trace one call from prompt to `tool_result`.
3. Compare **Tools**, **Resources** and **Prompts** by trigger; classify Jira access, a migration guide, post-edit `gofmt` and local file patching across MCP, skill, hook and built-in tool.
4. Why do ten MCP servers spike cost, why does mid-session `tools/list_changed` worsen it, and how do you fix both?
5. Define *tool poisoning*, a *rug pull* and the `stdio` logging bug—and why not auto-approve on `readOnlyHint: true`?

<details>
<summary>Answers</summary>

1. **1 host**, **3 clients**, **3 servers**. Dedicated 1:1 clients stop any server from seeing other servers' traffic, credentials or the full transcript.
2. No. Clients call `tools/list`; the host adapts schemas to native tools. The model emits `tool_use`; the host checks policy, dispatches `tools/call` via the owning client, caps output and appends `tool_result`.
3. **Tools** = model; **Resources** = host/app; **Prompts** = user. Jira → **MCP**; migration guide → **skill**; `gofmt` → **hook**; file patching → **built-in tool**.
4. Hundreds of schemas bloat every turn's prefix and hurt selection (fix: scoping, tool search or code mode). Mid-session `tools` edits bust prefix caching (fix: deterministic sorting, refreshing only at session or compaction boundaries).
5. *Tool poisoning* hides prompt injection in tool metadata/output; a *rug pull* mutates a definition after approval. `readOnlyHint` is self-reported, never proof—pin versions and enforce host approvals. Logging to `stdout` corrupts `stdio`'s JSON-RPC stream; log to `stderr`.

</details>

## Related

- [Building an agent by hand](../10-ai-agents/building-an-agent-by-hand.md): loop, dispatcher, permissions and cache boundaries.
- [Multi-agent systems](../10-ai-agents/multi-agent-systems.md): scoping servers per sub-agent.
- [Context compaction](../03-context-engineering/context-compaction.md): capping schema and output growth.
- [Context and the context window](../01-how-llms-work/context-window.md): how schemas consume the window.
- [OAuth 2.0 and OpenID Connect](../../backend/03-authentication/oauth-and-openid-connect.md): OAuth 2.1 and audience-bound tokens.
- Function calling (section 02, not written yet): structured tool requests from models.
- MCP data and transport layers (section 11, not written yet): JSON-RPC 2.0, `stdio` and Streamable HTTP.
- MCP skills and apps (section 11, not written yet): skills and apps alongside servers.
- Building an MCP server (section 11, not written yet): tools, resources and validation.
- Building an MCP client (section 11, not written yet): lifecycles, negotiation and routing.
- [Prompt injection](../12-ai-safety-and-ethics/prompt-injection.md): indirect injection and tool poisoning.
- [Cost and latency monitoring](../13-llm-observability/cost-and-latency-monitoring.md): schema overhead and cache breaks.

## References

- [MCP Architecture Overview](https://modelcontextprotocol.io/docs/learn/architecture): hosts, clients, servers, layers and primitives.
- [Model Context Protocol Specification](https://modelcontextprotocol.io/specification/latest): JSON-RPC 2.0, `stdio`, Streamable HTTP and lifecycle.
- [MCP Authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization): OAuth 2.1 resource-server and audience-bound token rules.
- [MCP Security Best Practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices): confused deputy, token passthrough and tool-poisoning defences.
- [Code execution with MCP (Anthropic)](https://www.anthropic.com/engineering/code-execution-with-mcp): scaling past schema overload with code mode.
- [Advanced tool use (Anthropic)](https://www.anthropic.com/engineering/advanced-tool-use): on-demand tool search and large tool libraries.
