# Back End Developer (AI Infrastructure) at Alignerr

2026-12-06 · job mode · claude

## Plan

This is a flexible, remote hourly contract (10-40 hrs/week) at Alignerr, Labelbox's expert network. The work is building or evaluating backend services, APIs and data pipelines that support AI training, evaluation and agent workloads, on a stack that is mostly Node.js/TypeScript and Python on GCP and Kubernetes, with Postgres/Spanner and Kafka/Pub/Sub. The interview will focus on API design, databases, message-driven pipelines, containers and multi-tenant isolation, auth and security for agent sandboxes, and working on your own asynchronously, with some questions on how LLM training and evaluation data is produced and graded.

## Topics

| Topic | Handbook coverage | Pages |
|---|---|---|
| RESTful and GraphQL API design | partial | [http](../../concepts/basics/01-internet/http.md), [http versions](../../concepts/basics/01-internet/http-versions.md) |
| Relational databases and query performance | covered | [relational databases compared](../../concepts/backend/01-relational-databases/relational-databases-compared.md), [n plus one problem](../../concepts/backend/01-relational-databases/n-plus-one-problem.md) |
| Transactions, isolation and correctness (e.g. payouts) | partial | [relational databases compared](../../concepts/backend/01-relational-databases/relational-databases-compared.md) |
| Message queues and event-driven pipelines | missing | – |
| Containers, Kubernetes and sandbox isolation | missing | – |
| Authentication, authorization and agent security | missing | – |
| Caching and high-throughput performance | missing | – |
| Reliability patterns: rate limiting, backpressure, circuit breakers, observability | missing | – |
| Microservices and distributed systems architecture | missing | – |
| Testing and CI/CD | missing | – |
| LLM training, inference and evaluation basics | partial | [training and inference](../../concepts/ai/01-how-llms-work/training-and-inference.md), [fine tuning](../../concepts/ai/01-how-llms-work/fine-tuning.md), [large language models](../../concepts/ai/01-how-llms-work/large-language-models.md), [tokens](../../concepts/ai/01-how-llms-work/tokens.md), [context window](../../concepts/ai/01-how-llms-work/context-window.md) |
| AI agents and deterministic evaluation (RL environments) | missing | [common terminology](../../concepts/ai/01-how-llms-work/common-terminology.md) |

## Knowledge gaps

| Page to create | Path | Status | Why |
|---|---|---|---|
| Message brokers: queues and event streams | `concepts/backend/12-message-brokers/message-brokers-queues-and-event-streams.md` | drafted | Kafka and Pub/Sub are core to Labelbox's stack, and the JD names message queues and event-driven design. Questions on delivery guarantees, ordering and idempotent consumers are likely, and no page covers them. |
| Container orchestration | `concepts/backend/11-containers/container-orchestration.md` | drafted | The JD names Docker and Kubernetes, and the RMA sandbox work depends on scheduling, isolation and capacity. No page covers them. |
| Transactions and ACID | `concepts/backend/09-more-about-databases/transactions-and-acid.md` | drafted | Payouts, assessment scoring and grading runs need exactly-once effects. The existing database page explains isolation defaults but not how to use transactions safely. |
| REST | `concepts/backend/02-apis/rest.md` | drafted | API design is the first required skill in the JD, and Labelbox uses GraphQL. The handbook only covers HTTP itself. |
| OAuth and OpenID Connect | `concepts/backend/03-authentication/oauth-and-openid-connect.md` | drafted | Layered permissions and keeping credentials away from agents are central to the Labelbox blog, and the JD lists auth as a nice-to-have. No page covers tokens or OAuth. |
| Deterministic evals | `concepts/ai/14-llm-evaluations/deterministic-evals.md` | drafted | Horizon grades agent runs with deterministic verifiers, and a backend contractor may write these tasks and graders. The AI track has no evaluation pages yet. |

## Questions

1. **[warm-up]** Tell me briefly about a backend system you built or maintained recently: what it did, what stack it used, and which part of it you owned.
   - Expected: Gives a concrete system with its scale and stack; Makes clear which part they personally owned; Mentions a trade-off or production lesson
2. **[technical]** Say you're designing an API that lets clients submit expert-labelled tasks and fetch graded results. How would you choose between REST and GraphQL, and how would you handle pagination, versioning and retries that might create duplicates?
   - Expected: Compares resource-oriented REST with GraphQL's flexible queries, and notes the N+1 risk on GraphQL resolvers; Prefers cursor pagination to offset pagination for large, changing lists; Uses idempotency keys on POST, correct status codes and safe methods; Has a versioning or schema-evolution strategy
3. **[technical]** An endpoint that lists projects with each one's expert assignments has become slow as the data grew. How would you diagnose it, and what would you fix?
   - Expected: Spots N+1 queries from logs or query counts, and fixes them with a join, a batched IN query or a dataloader; Uses EXPLAIN to check indexes on the foreign keys and filter columns; Considers pagination, and caching only after the queries are fixed
4. **[technical]** Experts are paid weekly based on approved hours. How would you make sure nobody is paid twice or missed, even if the payout job crashes halfway through?
   - Expected: Gives each payout an idempotency key with a unique constraint, and uses a state machine (pending, sent, confirmed); Uses a transaction or outbox pattern so the DB write and the external payment call can't drift apart; Reconciles against the payment provider and keeps an audit log; Understands which isolation level is in use and the race conditions it allows
5. **[technical]** Graded agent runs are published to Kafka or Pub/Sub and consumed by several downstream services. What delivery guarantees do you design for, and how do you handle ordering, duplicates and poison messages?
   - Expected: Assumes at-least-once delivery and makes consumers idempotent; Gets ordering from partition keys, and only within a key; Routes poison messages to a dead-letter queue, retries with backoff, and watches consumer lag; Knows the difference between a queue and a log or stream (replay, consumer groups)
6. **[design]** Design the backend for running AI-agent tasks in isolated sandboxes for many enterprise customers: each run gets a workspace, tools and a deterministic verifier, and idle compute should be released without losing files.
   - Expected: Isolates tenants per org (namespaces or separate pods, network policies, gVisor or microVMs) and uses quotas for capacity; Snapshots state to object storage on idle and restores it on resume, and is clear which state is ephemeral and which persists; Keeps credentials in a vault behind a proxy rather than giving them to the agent, with least-privilege scoped tokens and a small blast radius; Has a scheduling queue, a verifier that grades the final environment state deterministically, and observability
7. **[behavioral]** Tell me about a time you debugged a hard production issue mostly on your own, with the team asleep in another time zone. How did you investigate, and how did you hand it off?
   - Expected: Investigated methodically, using logs, metrics and traces to narrow the cause; Mitigated before fixing it properly, and judged the risk of acting alone; Wrote clear asynchronous handoff notes or a postmortem for teammates in other time zones
8. **[company]** Alignerr coding work can mean building production services, or writing and grading backend tasks for RL environments like Horizon. Which appeals to you, and what makes a backend task a good training or evaluation example?
   - Expected: Understands Labelbox's business: data, RL environments and evaluations for AI labs; A good task is realistic, takes several steps, and can be verified deterministically without loopholes for reward hacking; Values clear rubrics, reproducibility and work that can be checked; Asks which stack and systems the contract actually touches
