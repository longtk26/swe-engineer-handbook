---
title: Backend track
track: backend
roadmap: https://roadmap.sh/backend
---

# Backend track

How to build the server side of applications: databases, APIs, authentication, caching and security, then the advanced topics (testing, containers, message brokers, architecture, real-time data and scaling) that keep a system working under real load.

The order follows the [Backend roadmap](https://roadmap.sh/backend). Read the sections in order the first time; later, jump to any page. Start with the [Basics](../basics/): how the internet works, which every role needs, is explained there and not repeated here.

**Progress:** 9 approved · 12 draft · 0 needs-rewrite · 33 not-started (54 pages)

Status legend: ⬜ not-started · 📝 draft · 🔁 needs-rewrite · ✅ approved · ↪ covered on a page in another section or track. The **Covers** column lists the roadmap topics a page includes when it combines several of them.

## Sections

| # | Section | Pages | What it's about |
|---|---|---|---|
| 01 | [Relational Databases](01-relational-databases/) | 2 | How the main SQL databases work inside, and the N+1 problem |
| 02 | [APIs](02-apis/) | 5 | REST, GraphQL, gRPC and other API styles, and OpenAPI |
| 03 | [Authentication](03-authentication/) | 4 | Sessions, tokens, JWT, OAuth, OpenID Connect and SAML |
| 04 | [Caching](04-caching/) | 3 | Caching on the server and over HTTP |
| 05 | Web Servers | 2 | Nginx, Apache, Caddy and what a web server does |
| 06 | [Web Security](06-web-security/) | 4 | Password hashing, OWASP risks, HTTPS and server hardening |
| 09 | [More about Databases](09-more-about-databases/) | 5 | ORMs, transactions, normalisation, failures and profiling |
| 10 | Testing | 3 | Unit, integration and functional tests |
| 11 | Containers | 0 | Containers and container orchestration: covered in the DevOps track |
| 12 | [Message Brokers](12-message-brokers/) | 2 | Queues and event streams: Kafka and RabbitMQ |
| 13 | [Architectural Patterns](13-architectural-patterns/) | 4 | Monoliths, microservices, serverless and more |
| 14 | Search Engines | 1 | Full-text search with Elasticsearch and Solr |
| 15 | Real-Time Data | 1 | Polling, server-sent events and WebSockets |
| 16 | [Scaling Databases](16-scaling-databases/) | 4 | Indexes, replication, sharding and the CAP theorem |
| 17 | [NoSQL Databases](17-nosql-databases/) | 4 | SQL vs NoSQL, design patterns, and document, key-value, column, graph and time-series databases |
| 18 | [Building for Scale](18-building-for-scale/) | 6 | Observability and patterns that keep systems up under load |
| 19 | [Interview Questions](19-interview-questions/) | 4 | Above-mid-level backend interview traps plus fresher fundamentals mid-level engineers forget |

## Concepts by section

### 01 Relational Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Relational databases compared](01-relational-databases/relational-databases-compared.md) | Relational Databases | Relational Databases, PostgreSQL, Oracle, MySQL | ✅ approved |
| [The N+1 problem](01-relational-databases/n-plus-one-problem.md) | Relational Databases | N+1 Problem | ✅ approved |

### 02 APIs

| Concept | Group | Covers | Status |
|---|---|---|---|
| [REST](02-apis/rest.md) | API Styles | REST | ✅ approved |
| GraphQL | API Styles | GraphQL | ⬜ not-started |
| gRPC | API Styles | gRPC | ⬜ not-started |
| API styles compared | API Styles | Learn about APIs, JSON APIs, SOAP | ⬜ not-started |
| OpenAPI specifications | Learn about APIs | Open API Specs | ⬜ not-started |

### 03 Authentication

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Authentication basics: passwords, sessions and tokens](03-authentication/authentication-basics.md) | Authentication | Authentication, Basic Authentication, Token Authentication, Cookie Based Auth | ✅ approved |
| JWT | Authentication | | ⬜ not-started |
| [OAuth and OpenID Connect](03-authentication/oauth-and-openid-connect.md) | Authentication | OAuth, OpenID | ✅ approved |
| SAML | Authentication | | ⬜ not-started |

### 04 Caching

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Caching basics](04-caching/caching-basics.md) | Caching | Caching | ✅ approved |
| HTTP caching | Caching | HTTP Caching, Cache-Control (Frontend 17) | ⬜ not-started |
| Server-side caching: Redis and Memcached | Server Side | Redis, Memcached | ⬜ not-started |

### 05 Web Servers

| Concept | Group | Covers | Status |
|---|---|---|---|
| What a web server does | Learn about Web Servers | Learn about Web Servers | ⬜ not-started |
| Web servers compared | Learn about Web Servers | Nginx, Apache, Caddy, MS IIS | ⬜ not-started |

### 06 Web Security

| Concept | Group | Covers | Status |
|---|---|---|---|
| Hashing passwords | Hashing Algorithms | Web Security, MD5, SHA, scrypt, bcrypt | ⬜ not-started |
| [OWASP Top 10 for backends](06-web-security/owasp-top-10-for-backends.md) | Web Security | OWASP Risks | 📝 draft |
| HTTPS and TLS | Web Security | HTTPS, SSL/TLS | ⬜ not-started |
| Server security | Web Security | | ⬜ not-started |
| CORS | Web Security | | ↪ Frontend 11 CORS |
| Content Security Policy (CSP) | Web Security | CSP | ↪ Frontend 11 Content Security Policy |

### 09 More about Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| ORMs | More about Databases | | ⬜ not-started |
| [Transactions and ACID](09-more-about-databases/transactions-and-acid.md) | More about Databases | Transactions, ACID | ✅ approved |
| Normalisation | More about Databases | Normalization | ⬜ not-started |
| Database failure modes | More about Databases | Failure Modes | ⬜ not-started |
| Profiling database performance | More about Databases | Profiling Performance | ⬜ not-started |

### 10 Testing

| Concept | Group | Covers | Status |
|---|---|---|---|
| Unit testing | Testing | | ⬜ not-started |
| Integration testing | Testing | | ⬜ not-started |
| Functional testing | Testing | | ⬜ not-started |

### 11 Containers

| Concept | Group | Covers | Status |
|---|---|---|---|
| Containers | Containerization | Containerization, LXC | ↪ DevOps 04 Containers |
| Container orchestration | Container Orchestration | Container Orchestration | ↪ DevOps 15 Container orchestration |

### 12 Message Brokers

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Message brokers: queues and event streams](12-message-brokers/message-brokers-queues-and-event-streams.md) | Message Brokers | Message Brokers | ✅ approved |
| Kafka and RabbitMQ compared | Message Brokers | Kafka, RabbitMQ | ⬜ not-started |

### 13 Architectural Patterns

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Monoliths, SOA and microservices](13-architectural-patterns/monoliths-soa-and-microservices.md) | Architectural Patterns | Architectural Patterns, Monolith, SOA, Microservices | 📝 draft |
| Serverless | Architectural Patterns | | ⬜ not-started |
| Service mesh | Architectural Patterns | | ⬜ not-started |
| Twelve-factor apps | Architectural Patterns | Twelve Factor Apps | ⬜ not-started |

### 14 Search Engines

| Concept | Group | Covers | Status |
|---|---|---|---|
| Search engines: Elasticsearch and Solr | Search Engines | Search Engines, Elasticsearch, Solr | ⬜ not-started |

### 15 Real-Time Data

| Concept | Group | Covers | Status |
|---|---|---|---|
| Real-time data: polling, server-sent events and WebSockets | Real-Time Data | Real-Time Data, Long / Short Polling, Server Sent Events, WebSockets | ⬜ not-started |

### 16 Scaling Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Database indexes](16-scaling-databases/database-indexes.md) | Scaling Databases | | 📝 draft |
| [Data replication](16-scaling-databases/data-replication.md) | Scaling Databases | | 📝 draft |
| Sharding | Scaling Databases | Sharding Strategies | ⬜ not-started |
| The CAP theorem | Scaling Databases | CAP Theorem | ⬜ not-started |

### 17 NoSQL Databases

| Concept | Group | Covers | Status |
|---|---|---|---|
| [SQL vs NoSQL: when to use which](17-nosql-databases/sql-vs-nosql.md) | NoSQL Databases | | 📝 draft |
| Types of NoSQL databases | NoSQL Databases | NoSQL Databases | ⬜ not-started |
| [Database design patterns: SQL and NoSQL](17-nosql-databases/database-design-patterns.md) | NoSQL Databases | | 📝 draft |
| NoSQL databases compared | NoSQL Databases | Firebase, RethinkDB, Redis, DynamoDB, MongoDB, CouchDB, Cassandra, ScyllaDB, ClickHouse, Neo4j, AWS Neptune, DGraph, Influx DB, TimescaleDB | ⬜ not-started |

### 18 Building for Scale

| Concept | Group | Covers | Status |
|---|---|---|---|
| Building for scale | Building For Scale | Building For Scale | ⬜ not-started |
| [Observability: instrumentation, monitoring and telemetry](18-building-for-scale/observability.md) | Building For Scale | Observability, Instrumentation, Monitoring, Telemetry | 📝 draft |
| Graceful degradation | Mitigation Strategies | | ⬜ not-started |
| [Throttling and rate limiting](18-building-for-scale/throttling-and-rate-limiting.md) | Mitigation Strategies | Throttling | 📝 draft |
| Backpressure and load shifting | Mitigation Strategies | Backpressure, Loadshifting | ⬜ not-started |
| [Circuit breakers](18-building-for-scale/circuit-breakers.md) | Mitigation Strategies | Circuit Breaker | 📝 draft |

### 19 Interview Questions

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Fresher basics mid-level engineers forget](19-interview-questions/fresher-basics-mid-engineers-forget.md) | Fundamentals | SQL execution order, NULLs, HTTP PUT/PATCH, TCP flow vs congestion, processes vs threads, hashing vs encryption | ✅ approved |
| [Concurrency, transactions and data consistency](19-interview-questions/concurrency-and-data-consistency.md) | Above Mid-Level | Lost updates, SKIP LOCKED, fencing tokens, transactional outbox, sagas, write skew | 📝 draft |
| [APIs, caching and scaling traps](19-interview-questions/apis-caching-and-scaling-traps.md) | Above Mid-Level | Idempotency keys, cache-aside races, stampedes, B-tree write cost, PgBouncer, hot shards | 📝 draft |
| [Networking, OS and production reliability](19-interview-questions/networking-os-and-production-reliability.md) | Above Mid-Level | TIME_WAIT, file descriptors, HTTP/2 HoL, stale DNS, Kubernetes SIGTERM, backpressure | 📝 draft |

## Notes

- **Shared topics.** The Internet section, which every role needs, lives in the [Basics](../basics/). Version control, the roadmap's Frontend Basics and Backend Languages blocks, and schema migrations are left out of the handbook, and so are the roadmap's SQLite, MariaDB and MS SQL topics: the databases compared are PostgreSQL, MySQL and Oracle. HTTPS and HTTP caching live here and the Frontend track points to them; the roadmap's AI in Development block is left out here because the AI track covers it; CI/CD, containers and container orchestration live in the DevOps track. CORS and CSP live in the Frontend track because they are browser rules, even though the server sets them.
- **GraphQL** as an API style is in 02 APIs here; GraphQL client libraries are in Frontend 17.
- **Containers** get a short introduction here; the DevOps track will go deeper.
- Section folders are created when a section is written. How pages are split may still change when each section is written.
