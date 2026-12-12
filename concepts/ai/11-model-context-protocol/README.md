---
title: 11 Model Context Protocol (MCP)
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# 11 Model Context Protocol (MCP)

The open protocol for connecting AI applications and agent harnesses to external tools, data sources and prompt templates without writing one-off glue for every integration. MCP comes right after AI agents because once an agent runs a tool-calling loop, you need a standard, secure and maintainable way to connect that loop to local and remote systems.

![How MCP connects a host and its clients over JSON-RPC 2.0 to local and remote servers exposing tools, resources and prompts](diagrams/mcp-overview.drawio.svg)

**In short:** a host runs isolated MCP clients alongside skills and apps, speaks JSON-RPC 2.0 over `stdio` or Streamable HTTP to local and remote servers, and exposes their tools, resources and prompts.

## Concepts

Grouped as on the roadmap.

### Core Components

| Concept | Status | In one line |
|---|---|---|
| [What is MCP](what-is-mcp.md) | 📝 draft | Host, client and server architecture, core primitives, transports, harness integration and security boundaries |
| MCP data and transport layers | ⬜ not-started | JSON-RPC 2.0 message framing, capability negotiation, `stdio` and Streamable HTTP |
| MCP skills and apps | ⬜ not-started | Procedural skills and interactive apps working alongside MCP servers |
| Building an MCP server | ⬜ not-started | Exposing tools, resources and prompts safely with schema validation and clear errors |
| Building an MCP client | ⬜ not-started | Managing server lifecycles, tool discovery, routing and permissions inside a host |
| Connecting to local and remote servers | ⬜ not-started | Running local `stdio` subprocesses vs remote Streamable HTTP servers with OAuth |

## Before this section

- [10 AI Agents](../10-ai-agents/): models that decide which tools to call in a loop inside an agent harness.

## After this section

- [12 AI Safety and Ethics](../12-ai-safety-and-ethics/): prompt injection, privacy, bias, moderation and safe defaults.
