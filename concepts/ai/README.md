---
title: AI Engineer track
track: ai
roadmap: https://roadmap.sh/ai-engineer
---

# AI Engineer track

How to build products on top of AI models: how LLMs work, how to prompt them and feed them the right context, how to add search over your own data (embeddings, vector databases, RAG), how to build agents and MCP servers, and how to keep all of it safe, observable and tested.

The order follows the [AI Engineer roadmap](https://roadmap.sh/ai-engineer). Read the sections in order the first time; later, jump to any page.

**Progress:** 0 approved · 10 draft · 0 needs-rewrite · 84 not-started (94 pages)

Status legend: ⬜ not-started · 📝 draft · 🔁 needs-rewrite · ✅ approved · ↪ covered on another page. The **Covers** column lists the roadmap topics a page includes when it combines several of them.

## Sections

| # | Section | Pages | What it's about |
|---|---|---|---|
| 01 | [Introduction](01-introduction/) | 3 | What an AI engineer does, and how the role differs from an ML engineer |
| 02 | [How LLMs Work](02-how-llms-work/) | 7 | Tokens, context, sampling, training, inference: the basics everything else builds on |
| 03 | Prompt Engineering | 8 | Writing instructions a model follows well, and how apps talk to models |
| 04 | Context Engineering | 12 | Choosing and managing everything the model sees, not only the prompt |
| 05 | Types of Models | 6 | Pre-trained, closed, open and self-hosted models, and where to get them |
| 06 | Choosing the Right Model | 5 | Comparing models and the APIs used to call them |
| 07 | Embeddings | 2 | Turning text into numbers that capture meaning |
| 08 | Embedding Models | 2 | The models that make embeddings, and how to pick one |
| 09 | Vector Databases | 4 | Storing embeddings and finding the closest ones fast |
| 10 | RAG | 7 | Answering from your own documents: chunk, retrieve, generate |
| 11 | AI Agents | 6 | Models that use tools in a loop to finish a task |
| 12 | Model Context Protocol (MCP) | 6 | The standard way to connect models to tools and data |
| 13 | AI Safety and Ethics | 6 | Prompt injection, privacy, bias, moderation and safe defaults |
| 14 | LLM Observability | 4 | Seeing what your AI app does in production |
| 15 | LLM Evaluations | 5 | Measuring whether outputs are good |
| 16 | Regression Testing | 1 | Making sure a change doesn't make things worse |
| 17 | Multimodal AI | 7 | Images, video and audio, in and out |
| 18 | Development Tools | 3 | Coding with AI: how it changes the work, and the tools |

## Concepts by section

### 01 Introduction

| Concept | Group | Covers | Status |
|---|---|---|---|
| [What is an AI engineer](01-introduction/what-is-an-ai-engineer.md) | Introduction | What is an AI Engineer?, Roles and Responsibilities | 📝 draft |
| [Impact on product development](01-introduction/impact-on-product-development.md) | Introduction | | 📝 draft |
| [AI engineer vs ML engineer](01-introduction/ai-engineer-vs-ml-engineer.md) | Introduction | | 📝 draft |

### 02 How LLMs Work

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Large language models](02-how-llms-work/large-language-models.md) | Common Terminology | Large Language Model (LLM) | 📝 draft |
| [Training and inference](02-how-llms-work/training-and-inference.md) | Common Terminology | Training, Inference | 📝 draft |
| [Fine-tuning](02-how-llms-work/fine-tuning.md) | Common Terminology | | 📝 draft |
| [Common terminology](02-how-llms-work/common-terminology.md) | Common Terminology | AI vs AGI, Embeddings, Vector DBs, AI Agents, RAGs, Prompt Engineering, Context Engineering, Harness Engineering, Inference Engineering | 📝 draft |
| [Tokens](02-how-llms-work/tokens.md) | Core LLM Elements | | 📝 draft |
| [Context and the context window](02-how-llms-work/context-window.md) | Core LLM Elements | Context, Context Window | 📝 draft |
| [Sampling parameters](02-how-llms-work/sampling-parameters.md) | Core LLM Elements | Sampling Parameters, Temperature, Top-K, Top-P, Repetition Penalties | 📝 draft |

### 03 Prompt Engineering

| Concept | Group | Covers | Status |
|---|---|---|---|
| Prompt anatomy | Prompt Anatomy | Input Format, Role & Behavior, Context, Constraints | ⬜ not-started |
| System prompts | Prompt Anatomy | System Prompting | ⬜ not-started |
| Structured output | Prompt Anatomy | | ⬜ not-started |
| Zero-shot and few-shot prompting | Prompting Techniques | Zero-Shot, Few-Shot | ⬜ not-started |
| Chain of thought | Prompting Techniques | CoT | ⬜ not-started |
| ReAct | Prompting Techniques | | ↪ 11 ReAct |
| Function calling | Model Interaction | Function Calling, Tools & Function Calling (11) | ⬜ not-started |
| Prompt caching | Model Interaction | | ⬜ not-started |
| Streaming responses | Model Interaction | | ⬜ not-started |

### 04 Context Engineering

| Concept | Group | Covers | Status |
|---|---|---|---|
| Context vs prompt engineering | Fundamentals | Context vs Prompt Eng. | ⬜ not-started |
| The context layer | Fundamentals | What is a Context Layer? | ⬜ not-started |
| Context sources | Fundamentals | Context Sources, MCP (overview; details in 12) | ⬜ not-started |
| Context security | Fundamentals | | ⬜ not-started |
| Context evaluation | Fundamentals | | ⬜ not-started |
| RAG and dynamic filters | Context Eng. Techniques | | ⬜ not-started |
| Memory systems | Context Eng. Techniques | Memory Systems, State & Historical Context | ⬜ not-started |
| Context compaction | Context Eng. Techniques | | ⬜ not-started |
| Long-context processing | Context Eng. Techniques | | ⬜ not-started |
| Multi-agent context: sharing and isolation | Context Eng. Techniques | Multi-agent Context Sharing, Context Isolation | ⬜ not-started |
| Context failure modes | Context Eng. Techniques | | ⬜ not-started |
| Context warehouses compared | Tools & Context Warehouses | modus, DataHub, Atlan, PostHog | ⬜ not-started |

### 05 Types of Models

| Concept | Group | Covers | Status |
|---|---|---|---|
| Pre-trained models | Type of Models | | ⬜ not-started |
| Closed vs open-source models | Type of Models | | ⬜ not-started |
| Self-hosted models | Type of Models | | ⬜ not-started |
| Hugging Face | Platforms & Ecosystem | Hugging Face, Hugging Face Tasks, Hugging Face Hub, Transformers.js | ⬜ not-started |
| Running models locally: Ollama and LM Studio | Platforms & Ecosystem | Ollama, LM Studio | ⬜ not-started |
| OpenRouter | Platforms & Ecosystem | | ⬜ not-started |

### 06 Choosing the Right Model

| Concept | Group | Covers | Status |
|---|---|---|---|
| How to choose a model | Choosing the Right Model | | ⬜ not-started |
| Closed models compared | Closed Models | Anthropic Claude, Google Gemini, OpenAI (GPT, o-series), Cohere, Mistral | ⬜ not-started |
| Open models compared | Open Source Models | Meta Llama, DeepSeek, Qwen, Gemma | ⬜ not-started |
| Model APIs and SDKs compared | APIs & SDKs | OpenAI Response API, Claude Messages API, Google Gemini API, Hugging Face Inference SDK | ⬜ not-started |
| OpenAI-compatible APIs | APIs & SDKs | | ⬜ not-started |

### 07 Embeddings

| Concept | Group | Covers | Status |
|---|---|---|---|
| What are embeddings | What are Embeddings | | ⬜ not-started |
| Use cases for embeddings | Use Cases for Embeddings | Semantic Search, Data Classification, Recommendation Systems, Anomaly Detection | ⬜ not-started |

### 08 Embedding Models

| Concept | Group | Covers | Status |
|---|---|---|---|
| Embedding models | Embedding Models | | ⬜ not-started |
| Embedding models compared | Proprietary Models, Open Source Models | OpenAI Embeddings API, Gemini Embedding, Cohere, Sentence Transformers, Models on Hugging Face, Jina | ⬜ not-started |

### 09 Vector Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| What a vector database does | Vector Databases | Purpose and Functionality | ⬜ not-started |
| Vector databases compared | Popular Vector DBs | Chroma, Pinecone, Weaviate, FAISS, LanceDB, Qdrant, Supabase, MongoDB Atlas | ⬜ not-started |
| Indexing embeddings | Implementing Vector Search | | ⬜ not-started |
| Similarity search | Implementing Vector Search | Performing Similarity Search | ⬜ not-started |

### 10 RAG

| Concept | Group | Covers | Status |
|---|---|---|---|
| What is RAG | What are RAGs? | | ⬜ not-started |
| RAG use cases | What are RAGs? | | ⬜ not-started |
| RAG vs fine-tuning | What are RAGs? | | ⬜ not-started |
| Chunking | Implementing RAG | | ⬜ not-started |
| Retrieval | Implementing RAG | Embedding, Vector Database, Retrieval Process | ⬜ not-started |
| Generation | Implementing RAG | | ⬜ not-started |
| RAG frameworks compared | Ways of Implementing RAG | Using SDKs Directly, LangChain, LlamaIndex, Haystack, RAGFlow | ⬜ not-started |

### 11 AI Agents

| Concept | Group | Covers | Status |
|---|---|---|---|
| What is an AI agent | AI Agents | | ⬜ not-started |
| Agent use cases | AI Agents | Agents Usecases | ⬜ not-started |
| ReAct | AI Agents | ReAct Prompting, ReAct (03) | ⬜ not-started |
| Tools and function calling | AI Agents | | ↪ 03 Function calling |
| Multi-agent systems | AI Agents | Multi-agents | ⬜ not-started |
| Building an agent by hand | Building AI Agents | Manual Implementation | ⬜ not-started |
| Agent SDKs compared | Building AI Agents | OpenAI AgentKit & Agent SDK, Claude Agent SDK, Vertex AI Agent Builder, Google ADK | ⬜ not-started |

### 12 Model Context Protocol (MCP)

| Concept | Group | Covers | Status |
|---|---|---|---|
| What is MCP | Core Components | MCP Host, MCP Client, MCP Server | ⬜ not-started |
| MCP data and transport layers | Core Components | Data Layer, Transport Layer | ⬜ not-started |
| MCP skills and apps | Core Components | Skills, Apps | ⬜ not-started |
| Building an MCP server | Core Components | | ⬜ not-started |
| Building an MCP client | Core Components | | ⬜ not-started |
| Connecting to local and remote servers | Core Components | Connect to Local Server, Connect to Remote Server | ⬜ not-started |

### 13 AI Safety and Ethics

| Concept | Group | Covers | Status |
|---|---|---|---|
| Prompt injection | Understanding AI Safety Issues | Prompt Injection Attacks | ⬜ not-started |
| Security and privacy | Understanding AI Safety Issues | Security and Privacy Concerns | ⬜ not-started |
| Bias and fairness | Understanding AI Safety Issues | | ⬜ not-started |
| Content moderation | Safety Best Practices | Content Moderation APIs | ⬜ not-started |
| Adversarial testing | Safety Best Practices | Conducting adversarial testing | ⬜ not-started |
| Safety best practices | Safety Best Practices | Adding end-user IDs in prompts, Robust prompt engineering, Know your Customers / Usecases, Constraining outputs and inputs | ⬜ not-started |

### 14 LLM Observability

| Concept | Group | Covers | Status |
|---|---|---|---|
| Tracing and logging | LLM Observability | | ⬜ not-started |
| Cost and latency monitoring | LLM Observability | | ⬜ not-started |
| Production monitoring | LLM Observability | | ⬜ not-started |
| Observability tools compared | Observability Tools | LangSmith, Langfuse, Helicone, Arize AI | ⬜ not-started |

### 15 LLM Evaluations

| Concept | Group | Covers | Status |
|---|---|---|---|
| Deterministic evals | Evaluation Types | | ⬜ not-started |
| Model-based evals | Evaluation Types | | ⬜ not-started |
| Human evals | Evaluation Types | | ⬜ not-started |
| Evaluation metrics | Evaluation Types | | ⬜ not-started |
| Evaluation tools compared | Evaluation Tools | DeepEval, RAGAS | ⬜ not-started |

### 16 Regression Testing

| Concept | Group | Covers | Status |
|---|---|---|---|
| Regression testing for LLM apps | Regression Testing | | ⬜ not-started |

### 17 Multimodal AI

| Concept | Group | Covers | Status |
|---|---|---|---|
| Multimodal use cases | Multimodal AI | Multimodal AI Usecases | ⬜ not-started |
| Image understanding | Multimodal AI Tasks | | ⬜ not-started |
| Image generation | Multimodal AI Tasks | | ⬜ not-started |
| Video understanding | Multimodal AI Tasks | | ⬜ not-started |
| Speech and audio | Multimodal AI Tasks | Audio Processing, Text-to-Speech, Speech-to-Text | ⬜ not-started |
| Multimodal APIs compared | Implementing Multimodal AI | OpenAI Vision API, DALL-E API, NanoBanana API, Whisper API, Hugging Face Models | ⬜ not-started |
| Multimodal frameworks | Implementing Multimodal AI | LangChain for Multimodal Apps, LlamaIndex for Multimodal Apps | ⬜ not-started |

### 18 Development Tools

| Concept | Group | Covers | Status |
|---|---|---|---|
| AI vs traditional coding | AI Assisted Coding Tools | AI vs Traditional Coding (Frontend 08, Backend 11) | ⬜ not-started |
| Using AI for code review, refactoring and docs | AI Assisted Coding Tools | Applications, Code Reviews, Refactoring, Docs Generation (Frontend 08, Backend 11) | ⬜ not-started |
| AI coding tools compared | AI Assisted Coding Tools | Claude Code, Gemini, Codex, Cursor, OpenCode, Replit, Copilot and Antigravity (Frontend 08, Backend 11) | ⬜ not-started |

## Notes

- Section folders are created when a section is written, so links appear as sections get drafted.
- The Frontend and Backend roadmaps both have an "AI in Development" block. Those topics live here, and both tracks point to these pages; section 18 has two extra pages for them.
- How pages for sections 03 to 18 are split may still change when each section is written. This index will be updated.
