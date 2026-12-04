---
title: Backend track
track: backend
roadmap: https://roadmap.sh/backend
---

# Backend track

How to build the server side of applications: a backend language, databases, APIs, authentication, caching and security, then the advanced topics (testing, containers, message brokers, architecture, real-time data and scaling) that keep a system working under real load.

The order follows the [Backend roadmap](https://roadmap.sh/backend). Read the sections in order the first time; later, jump to any page.

**Progress:** 0 approved · 7 draft · 0 needs-rewrite · 49 not-started (56 pages)

Status legend: ⬜ not-started · 📝 draft · 🔁 needs-rewrite · ✅ approved · ↪ covered on a page in another section or track. The **Covers** column lists the roadmap topics a page includes when it combines several of them.

## Sections

| # | Section | Pages | What it's about |
|---|---|---|---|
| 01 | Internet | 0 | How the internet works: covered in the Frontend track |
| 02 | Frontend Basics | 0 | HTML, CSS and JavaScript: covered in the Frontend track |
| 03 | [Backend Languages](03-backend-languages/) | 1 | Choosing a language to build backends in |
| 04 | [Version Control](04-version-control/) | 2 | Git, and hosting repositories on GitHub or GitLab |
| 05 | [Relational Databases](05-relational-databases/) | 4 | SQL databases, migrations and the N+1 problem |
| 06 | APIs | 5 | REST, GraphQL, gRPC and other API styles, and OpenAPI |
| 07 | Authentication | 4 | Sessions, tokens, JWT, OAuth, OpenID Connect and SAML |
| 08 | Caching | 3 | Caching on the server and over HTTP |
| 09 | Web Servers | 2 | Nginx, Apache, Caddy and what a web server does |
| 10 | Web Security | 4 | Password hashing, OWASP risks, HTTPS and server hardening |
| 11 | AI in Development | 0 | AI for coding and AI-powered features: covered in the AI track |
| 12 | CI/CD | 1 | Building, testing and deploying automatically |
| 13 | More about Databases | 5 | ORMs, transactions, normalisation, failures and profiling |
| 14 | Testing | 3 | Unit, integration and functional tests |
| 15 | Containers | 2 | Containers and container orchestration |
| 16 | Message Brokers | 2 | Queues and event streams: Kafka and RabbitMQ |
| 17 | Architectural Patterns | 4 | Monoliths, microservices, serverless and more |
| 18 | Search Engines | 1 | Full-text search with Elasticsearch and Solr |
| 19 | Real-Time Data | 1 | Polling, server-sent events and WebSockets |
| 20 | Scaling Databases | 4 | Indexes, replication, sharding and the CAP theorem |
| 21 | NoSQL Databases | 2 | Document, key-value, column, graph and time-series databases |
| 22 | Building for Scale | 6 | Observability and patterns that keep systems up under load |

## Concepts by section

### 01 Internet

| Concept | Group | Covers | Status |
|---|---|---|---|
| How the internet works, HTTP, domain names and DNS, hosting, browsers | Introduction | How does the internet work?, What is HTTP?, What is Domain Name?, What is hosting?, DNS and how it works?, Browsers and how they work? | ↪ Frontend 01 Internet |

### 02 Frontend Basics

| Concept | Group | Covers | Status |
|---|---|---|---|
| HTML, CSS and JavaScript | Frontend Basics | HTML, CSS, JavaScript | ↪ Frontend 02 HTML, 03 CSS, 04 JavaScript |

### 03 Backend Languages

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Choosing a backend language](03-backend-languages/choosing-a-backend-language.md) | Pick a Backend Language | JavaScript, Go, Python, Ruby, Java, C#, PHP, Rust | 📝 draft |

### 04 Version Control

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Git](04-version-control/git.md) | Version Control Systems | Git | 📝 draft |
| [Repository hosting](04-version-control/repository-hosting.md) | Repo Hosting Services | GitHub, GitLab | 📝 draft |

### 05 Relational Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Relational databases and SQL](05-relational-databases/relational-databases-and-sql.md) | Relational Databases | Relational Databases | 📝 draft |
| [Relational databases compared](05-relational-databases/relational-databases-compared.md) | Relational Databases | PostgreSQL, SQLite, Oracle, MySQL, MariaDB, MS SQL | 📝 draft |
| [Migrations](05-relational-databases/migrations.md) | Relational Databases | | 📝 draft |
| [The N+1 problem](05-relational-databases/n-plus-one-problem.md) | Relational Databases | N+1 Problem | 📝 draft |

### 06 APIs

| Concept | Group | Covers | Status |
|---|---|---|---|
| REST | API Styles | REST | ⬜ not-started |
| GraphQL | API Styles | GraphQL | ⬜ not-started |
| gRPC | API Styles | gRPC | ⬜ not-started |
| API styles compared | API Styles | Learn about APIs, JSON APIs, SOAP | ⬜ not-started |
| OpenAPI specifications | Learn about APIs | Open API Specs | ⬜ not-started |

### 07 Authentication

| Concept | Group | Covers | Status |
|---|---|---|---|
| Authentication basics: passwords, sessions and tokens | Authentication | Authentication, Basic Authentication, Token Authentication, Cookie Based Auth | ⬜ not-started |
| JWT | Authentication | | ⬜ not-started |
| OAuth and OpenID Connect | Authentication | OAuth, OpenID | ⬜ not-started |
| SAML | Authentication | | ⬜ not-started |

### 08 Caching

| Concept | Group | Covers | Status |
|---|---|---|---|
| Caching basics | Caching | Caching | ⬜ not-started |
| HTTP caching | Caching | HTTP Caching, Cache-Control (Frontend 17) | ⬜ not-started |
| Server-side caching: Redis and Memcached | Server Side | Redis, Memcached | ⬜ not-started |

### 09 Web Servers

| Concept | Group | Covers | Status |
|---|---|---|---|
| What a web server does | Learn about Web Servers | Learn about Web Servers | ⬜ not-started |
| Web servers compared | Learn about Web Servers | Nginx, Apache, Caddy, MS IIS | ⬜ not-started |

### 10 Web Security

| Concept | Group | Covers | Status |
|---|---|---|---|
| Hashing passwords | Hashing Algorithms | Web Security, MD5, SHA, scrypt, bcrypt | ⬜ not-started |
| OWASP Top 10 for backends | Web Security | OWASP Risks | ⬜ not-started |
| HTTPS and TLS | Web Security | HTTPS, SSL/TLS | ⬜ not-started |
| Server security | Web Security | | ⬜ not-started |
| CORS | Web Security | | ↪ Frontend 13 CORS |
| Content Security Policy (CSP) | Web Security | CSP | ↪ Frontend 13 Content Security Policy |

### 11 AI in Development

| Concept | Group | Covers | Status |
|---|---|---|---|
| How LLMs work | Learn the Basics | How LLMs work | ↪ AI 01 Large language models |
| AI vs traditional coding | Learn the Basics | AI vs Traditional Coding | ↪ AI 17 AI vs traditional coding |
| Embeddings and vectors | Learn the Basics | Embeddings, Vectors | ↪ AI 06 What are embeddings |
| RAG | Learn the Basics | RAGs | ↪ AI 09 What is RAG |
| AI coding tools | AI Assisted Coding | Claude Code, Cursor, Copilot, Antigravity | ↪ AI 17 AI coding tools compared |
| Using AI for code review, refactoring and docs | Applications | Code Reviews, Refactoring, Documentation Generation | ↪ AI 17 Using AI for code review, refactoring and docs |
| Prompting techniques | Building AI-powered features | Prompting Techniques | ↪ AI 02 Prompt Engineering |
| Agents | Building AI-powered features | Agents | ↪ AI 10 What is an AI agent |
| MCP | Building AI-powered features | MCP | ↪ AI 11 What is MCP |
| Skills | Building AI-powered features | Skills | ↪ AI 11 MCP skills and apps |
| AI providers | AI Providers | Gemini, OpenAI, Anthropic | ↪ AI 05 Model APIs and SDKs compared |
| Streaming | Integration Patterns | Streaming | ↪ AI 02 Streaming responses |
| Structured outputs | Integration Patterns | Structured Outputs | ↪ AI 02 Structured output |
| Function calling | Integration Patterns | Function Calling | ↪ AI 02 Function calling |

### 12 CI/CD

| Concept | Group | Covers | Status |
|---|---|---|---|
| CI/CD basics | CI / CD | | ⬜ not-started |

### 13 More about Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| ORMs | More about Databases | | ⬜ not-started |
| Transactions and ACID | More about Databases | Transactions, ACID | ⬜ not-started |
| Normalisation | More about Databases | Normalization | ⬜ not-started |
| Database failure modes | More about Databases | Failure Modes | ⬜ not-started |
| Profiling database performance | More about Databases | Profiling Performance | ⬜ not-started |

### 14 Testing

| Concept | Group | Covers | Status |
|---|---|---|---|
| Unit testing | Testing | | ⬜ not-started |
| Integration testing | Testing | | ⬜ not-started |
| Functional testing | Testing | | ⬜ not-started |

### 15 Containers

| Concept | Group | Covers | Status |
|---|---|---|---|
| Containers | Containerization | Containerization, LXC | ⬜ not-started |
| Container orchestration | Container Orchestration | | ⬜ not-started |

### 16 Message Brokers

| Concept | Group | Covers | Status |
|---|---|---|---|
| Message brokers: queues and event streams | Message Brokers | Message Brokers | ⬜ not-started |
| Kafka and RabbitMQ compared | Message Brokers | Kafka, RabbitMQ | ⬜ not-started |

### 17 Architectural Patterns

| Concept | Group | Covers | Status |
|---|---|---|---|
| Monoliths, SOA and microservices | Architectural Patterns | Architectural Patterns, Monolith, SOA, Microservices | ⬜ not-started |
| Serverless | Architectural Patterns | | ⬜ not-started |
| Service mesh | Architectural Patterns | | ⬜ not-started |
| Twelve-factor apps | Architectural Patterns | Twelve Factor Apps | ⬜ not-started |

### 18 Search Engines

| Concept | Group | Covers | Status |
|---|---|---|---|
| Search engines: Elasticsearch and Solr | Search Engines | Search Engines, Elasticsearch, Solr | ⬜ not-started |

### 19 Real-Time Data

| Concept | Group | Covers | Status |
|---|---|---|---|
| Real-time data: polling, server-sent events and WebSockets | Real-Time Data | Real-Time Data, Long / Short Polling, Server Sent Events, WebSockets | ⬜ not-started |

### 20 Scaling Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| Database indexes | Scaling Databases | | ⬜ not-started |
| Data replication | Scaling Databases | | ⬜ not-started |
| Sharding | Scaling Databases | Sharding Strategies | ⬜ not-started |
| The CAP theorem | Scaling Databases | CAP Theorem | ⬜ not-started |

### 21 NoSQL Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| Types of NoSQL databases | NoSQL Databases | NoSQL Databases | ⬜ not-started |
| NoSQL databases compared | NoSQL Databases | Firebase, RethinkDB, Redis, DynamoDB, MongoDB, CouchDB, Cassandra, ScyllaDB, ClickHouse, Neo4j, AWS Neptune, DGraph, Influx DB, TimescaleDB | ⬜ not-started |

### 22 Building for Scale

| Concept | Group | Covers | Status |
|---|---|---|---|
| Building for scale | Building For Scale | Building For Scale | ⬜ not-started |
| Observability: instrumentation, monitoring and telemetry | Building For Scale | Observability, Instrumentation, Monitoring, Telemetry | ⬜ not-started |
| Graceful degradation | Mitigation Strategies | | ⬜ not-started |
| Throttling and rate limiting | Mitigation Strategies | Throttling | ⬜ not-started |
| Backpressure and load shifting | Mitigation Strategies | Backpressure, Loadshifting | ⬜ not-started |
| Circuit breakers | Mitigation Strategies | Circuit Breaker | ⬜ not-started |

## Notes

- **Shared topics live in one track.** Git, HTTPS and HTTP caching live here and the Frontend track points to them; the Internet and HTML, CSS and JavaScript live in the Frontend track; AI in Development lives in the AI track. CORS and CSP live in the Frontend track because they are browser rules, even though the server sets them.
- **GraphQL** as an API style is in 06 APIs here; GraphQL client libraries are in Frontend 19.
- **Containers** get a short introduction here; the DevOps track will go deeper.
- Section folders are created when a section is written. How pages are split may still change when each section is written.
