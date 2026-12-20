---
title: Monoliths, SOA and microservices
track: backend
section: 13-architectural-patterns
group: Architectural Patterns
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Monoliths, SOA and microservices

> **TL;DR:** A **monolith** deploys the whole backend as one unit; **microservices** split it into independently deployable services organized around business capabilities, each owning its own database; **SOA** sits in between historically, using coarser enterprise services often wired through a central Enterprise Service Bus (ESB). Start with a **modular monolith** — one deployable unit with strict internal boundaries — and split out a service only when team contention, asymmetric scaling, or fault isolation justifies the **microservice premium**: losing local ACID transactions and SQL joins, adding network failures and distributed tracing, and maintaining separate pipelines and schemas.

## Why it matters

Architecture is a trade-off between **simple operations** and **independent change**. Inside a single process, calling another feature takes nanoseconds, refactoring is a compiler check, and updating two tables happens inside one ACID transaction. Moving that boundary across a network turns function calls into remote requests that can time out, fail halfway, or arrive twice — and turns one database transaction into an eventually consistent workflow.

Teams get burned from both ends. An unstructured monolith turns into a *big ball of mud* where every change risks breaking unrelated features and deployments grind to a halt. Splitting into twenty microservices too early produces a *distributed monolith* where small teams spend more time on Kubernetes configs, broken contracts and cross-service bugs than shipping product.

In a mid-level backend interview, you will rarely be asked to recite definitions alone. Interviewers test your judgement: "would you start this new product as a monolith or microservices?", "how do you keep a modular monolith clean?", "what breaks when each service gets its own database?", "how do you handle a multi-service checkout without 2PC?", and "how would you peel one bottleneck feature out of a live monolith without a big-bang rewrite?"

## How it works

### The four shapes compared

"Monolith" describes **how you deploy**, not **how clean the code is**. Separating a traditional monolith from a modular monolith clears up most confusion right away:

| Dimension | Traditional monolith | Modular monolith | SOA (enterprise) | Microservices |
|---|---|---|---|---|
| **Deployment unit** | One binary / container | One binary / container | Several coarser enterprise services | Many small, independently deployable services |
| **Internal boundaries** | Loose or layered (`controllers/`, `services/`, `models/`) with shared internals | Strict business modules with explicit interfaces and private internals | Enterprise services exposed via contracts (often SOAP/XML) | Business capabilities aligned to *bounded contexts* |
| **Database** | One shared database; any code joins any table | One database (often separate schemas), but each module owns its own tables | Often a shared enterprise database or canonical data model | **Database per service**; private storage reached only via API or events |
| **Communication** | In-process calls | In-process calls (or in-process events) | Often routed and transformed by a central **ESB** ("smart pipes") | Lightweight HTTP/REST, gRPC or async brokers ("dumb pipes") |
| **Transactions** | Local ACID | Local ACID | Local or distributed (often XA / 2PC in legacy setups) | Local per service; cross-service workflows use outboxes and **sagas** |
| **Scaling** | Scale the whole app together | Scale the whole app (or run the same binary in web/worker roles) | Scale per coarse service | Scale each service independently |
| **Main risk** | Tangled code, slow builds and risky deploys | Discipline slips and modules start importing each other's tables | Central ESB becomes a bottleneck and single point of coupling | Distributed complexity, eventual consistency and operational overhead |

### Deployment boundary is not code modularity

A well-structured **modular monolith** gives you clean domain boundaries without network hops. Each module (such as `orders`, `billing`, `catalog`) owns its code and its database tables, and exposes only a small public interface to the rest of the application.

The failure mode interviewers watch for is the **distributed monolith**: a system split into multiple deployable services that are still tightly coupled. Warning signs include:

- Service A reads or writes Service B's database tables directly.
- Deploying a feature requires releasing three services together in lockstep.
- A single user request triggers a long chain of synchronous RPCs where every service must be up for the call to succeed.
- Shared domain libraries force every service to upgrade and redeploy whenever a model changes.

If a team cannot enforce clean module boundaries inside one repository, splitting the code across a network only hides the coupling behind slower, flakier HTTP calls.

### SOA vs microservices

Microservices grew out of **Service-Oriented Architecture (SOA)**, and interviewers sometimes ask what actually separates them:

- **Smart pipes vs dumb pipes.** Classic SOA relied on an **Enterprise Service Bus (ESB)** — a heavyweight central layer that handled routing, protocol translation, XML/SOAP transformation and business orchestration. Microservices reverse that: **smart endpoints and dumb pipes** (Lewis and Fowler). Logic lives inside the services; the transport (HTTP, gRPC, Kafka, RabbitMQ) simply delivers messages.
- **Data sharing.** SOA systems commonly shared one large relational database or a company-wide canonical schema across services. Microservices treat a shared database as an anti-pattern: each service owns its private data store so it can evolve its schema without coordinating with other teams.
- **Scope and deployment.** SOA focused on reusing big enterprise services across an organization (often still deployed on shared application servers). Microservices optimize for small, autonomous teams deploying and scaling one service at a time.

### When to keep a modular monolith vs when to split

Martin Fowler's **Monolith First** rule holds for almost every new system: **start with a modular monolith**. Early in a product's life, business requirements shift weekly and your domain boundaries (*bounded contexts* — areas of the business where terms like "Account" or "Order" have one clear meaning) are still guesses. Moving code between two packages in a monolith takes an afternoon; moving data and ownership between two live microservices takes weeks.

You pay the **microservice premium** (extra infrastructure, distributed tracing, contract testing, eventual consistency) only when concrete pain justifies it:

| Trigger | What hurts in a monolith | Why extracting a service helps |
|---|---|---|
| **Team and release contention (Conway's Law)** | Multiple teams (often 30–50+ engineers across 5+ squads) collide on merge queues, shared release trains and flaky full-suite deploys | Each team owns one or a few services end to end and deploys on its own schedule |
| **Asymmetric scaling or hardware** | One workload needs GPUs, huge RAM or 40× the replicas (video transcoding, search indexing, ML inference) while normal API traffic stays light | Scale that workload on its own hardware profile without paying to replicate the whole app |
| **Fault and blast-radius isolation** | A memory leak or traffic spike in a noisy subsystem (webhooks, PDF exports, third-party sync) OOMs the process and takes down login and checkout | A crash or saturation stays contained to that service (paired with timeouts and circuit breakers) |
| **Compliance or security boundary** | Payment card data (PCI) or regulated PII forces strict audits and access controls on the whole codebase | Isolate regulated data and logic into a small, locked-down service with tighter audit scope |
| **Distinct tech or runtime need** | One capability genuinely needs a different runtime (e.g., Python for ML models alongside a Go API) | Each service chooses the right runtime without dragging it into the rest of the backend |

Notice what is **not** on that list: "we want cleaner code", "we have 100,000 users", or "we want to scale reads". Clean code comes from modular design inside the monolith; moderate traffic scales fine by running multiple stateless replicas of the monolith behind a load balancer with caching and PostgreSQL read replicas.

In practice, the choice is rarely binary. Many healthy mid-sized backends run a **hybrid**: a modular monolith for the core business domain (where strong transactions and fast iteration matter most) plus a few extracted services for heavy workers, real-time pipelines or isolated high-scale workloads.

### Data and consistency costs of microservices

Splitting processes is the easy part. Splitting the **database** is where the hard backend problems start.

#### 1. Database per service

Each microservice must own its tables (either its own database instance, or at minimum a separate logical database/schema with credentials that block other services from touching it). Other services access that data only through its API or by subscribing to its events.

This gives each service schema independence and lets it choose a store that fits its workload (*polyglot persistence*), but you immediately give up **cross-service foreign keys**, **cross-service SQL joins** and **multi-service ACID transactions**.

#### 2. Querying across services without SQL joins

Suppose an "Order history" page needs fields from `Orders`, `Customers` and `Products`. Two patterns replace a SQL `JOIN`:

| Pattern | How it works | Pros | Cons |
|---|---|---|---|
| **API composition** | An API gateway or BFF calls `Orders`, `Customers` and `Products` in parallel and joins the results in memory | Simple, always reads fresh data from the source of truth | Latency equals the slowest service; fails or degrades if any service is down; cannot easily filter/sort across large datasets without N+1 RPCs |
| **Event-fed read model (CQRS)** | The reporting or order-view service subscribes to `CustomerUpdated` and `ProductUpdated` events and keeps a local denormalised read table | Fast single-DB query; stays up even if `Customers` is temporarily down; supports complex filtering and pagination | Eventually consistent (brief lag after an update); extra storage, sync code and backfill logic |

#### 3. Cross-service writes: outboxes, sagas and idempotency

Traditional distributed transactions (**Two-Phase Commit / 2PC**, such as `PREPARE TRANSACTION` in PostgreSQL or XA in MySQL) lock rows across participating databases while a coordinator decides whether to commit or abort. If the coordinator stalls or a network partition happens mid-protocol, participants stay blocked holding locks — and 2PC does not work at all across heterogeneous stores or third-party APIs.

Instead, microservices coordinate multi-service writes with **eventual consistency**:

1. **Transactional outbox:** whenever a service commits a local write that must notify other services, it inserts the event into an `outbox` table in the *same local database transaction*. A relay publishes those rows to the message broker, avoiding dual-write bugs.
2. **Saga pattern:** a business workflow spanning several services becomes a sequence of **local transactions**. If step 3 fails (say, payment is declined), the saga runs **compensating transactions** — explicit business actions that undo steps 2 and 1 (release reserved stock, mark the order cancelled). Unlike a database `ROLLBACK`, intermediate states are visible to other requests, so designs must account for them (for example, marking an order `pending` until the saga finishes, a technique called a *semantic lock*).
3. **Idempotent handlers everywhere:** network retries and at-least-once broker delivery mean every API endpoint and event consumer must safely ignore duplicate deliveries using an idempotency key or processed-event table.

Sagas are coordinated in one of two ways:

| Style | How steps trigger each other | Good for | Watch out for |
|---|---|---|---|
| **Choreography** | Each service publishes domain events (`OrderCreated`, `StockReserved`); other services listen and react | Simple 2–3 step flows with few branches | Hard to see the whole workflow in one place; cyclic dependencies and silent stalls when steps grow |
| **Orchestration** | A dedicated orchestrator (code or workflow engine) sends commands to each participant and drives retries and compensations | Complex 4+ step workflows (checkout, onboarding, payouts) where visibility and clear error handling matter | Orchestrator can turn into a bloated "god service" if you put domain business rules inside it instead of just coordination |

### Operational and network costs of microservices

Even when the data model is clean, distributing a system introduces a permanent operational tax:

- **Network latency and partial failures.** An in-process call takes nanoseconds and either returns or crashes the process. A network call takes milliseconds, passes through DNS, load balancers and TLS, and can hang indefinitely without telling you whether the server committed the write. Every outbound call now needs explicit timeouts, deadline propagation, capped retries with jitter, bulkheads and circuit breakers.
- **Compound availability and tail latency.** If a user request synchronously chains 5 services (`A → B → C → D → E`), each with 99.5% availability, combined availability drops to `0.995^5 ≈ 97.5%` (over 18 hours of downtime a month). Tail latency compounds the same way: calling 5 services in parallel means the request waits for the slowest `p99` among them. Prefer shallow synchronous call graphs (ideally 1–2 hops) and move non-blocking work to async events.
- **Observability is no longer optional.** You cannot debug a failing request by tailing one log file. You need structured logs shipped centrally, RED metrics per service, and **distributed tracing** propagating W3C `traceparent` headers across HTTP, gRPC and message broker headers.
- **Backward-compatible contracts.** Because services deploy independently, old and new versions run side by side. Never rename or remove an API field or event attribute in one deploy. Use **expand-and-contract**: add the new field alongside the old one, migrate all callers/consumers, verify zero traffic on the old field, then remove it in a later release.
- **Platform and testing overhead.** Each service adds its own CI/CD pipeline, container image, service discovery, secrets/mTLS configuration, database migrations, backups, dashboards and on-call alerts. Full end-to-end tests across 20 services become slow and flaky, so teams lean on unit tests, per-service integration tests and **contract tests** between producers and consumers.

### Migrating safely: Strangler Fig and splitting data

When a monolith truly outgrows a single deployable unit, a **big-bang rewrite** (freezing features for 18 months to rebuild everything as microservices) almost always fails: requirements keep moving, edge cases buried in the legacy code get rediscovered late, and nothing ships until the end.

The proven approach is the **Strangler Fig pattern**:

1. **Place a routing facade** (API gateway or reverse proxy) in front of the monolith so clients hit one stable entry point.
2. **Pick one high-value, low-coupling seam first** — not the most tangled core table. Good first candidates are a self-contained bottleneck (notifications, search indexing, PDF exports, billing webhooks) where the payoff is immediate and rollback is cheap.
3. **Break coupling inside the monolith before extracting.** Remove foreign keys and direct SQL joins pointing into the module's tables; route all other modules through the target module's interface while it still runs in-process.
4. **Split the database incrementally.** Create the new service's database, backfill historical rows, and keep it in sync with the monolith (via transactional outbox / CDC or careful dual-writes with verification). Shift **reads** to the new service first (shadow reads / dark launches let you compare outputs safely), then shift **writes** through the routing facade.
5. **Delete the old code and tables** once the new service is stable in production, then decide whether another extraction is even needed.

## In practice

### Enforcing module boundaries inside a Go modular monolith

Go's `internal/` package visibility rule makes a modular monolith easy to enforce at compile time. Each module keeps its domain logic, repository and SQL queries under `internal/`, and exposes only a thin contract package (`billing.Client`, plain DTOs — never ORM models or raw `*sql.DB` handles):

```text
cmd/api/main.go             # wires modules together in one binary
internal/
  orders/
    handler.go
    service.go              # depends only on billing.Invoicer interface
    repo.go                 # queries ONLY orders.* tables
  billing/
    contract.go             # exported interface + DTOs shared across modules
    service.go
    repo.go                 # queries ONLY billing.* tables
```

```go
// internal/billing/contract.go — the only surface other modules import.
package billing

import "context"

type InvoiceRequest struct {
	OrderID     string
	CustomerID  string
	AmountCents int64
}

type Invoicer interface {
	CreateInvoice(ctx context.Context, req InvoiceRequest) (string, error)
}
```

```go
// internal/orders/service.go — calls billing through the interface, never queries billing.invoices.
type OrderService struct {
	repo     *Repository
	invoicer billing.Invoicer
}
```

Pair that package layout with **separate PostgreSQL schemas** (`orders.orders`, `billing.invoices`) and a linter or DB role check that forbids `orders` from querying `billing.*` tables. While the app stays a monolith, `OrderService` receives the in-process `billing.Service` (nanosecond call, zero network overhead, optional shared transaction when truly required). If `billing` ever needs to become its own microservice for PCI scope or independent scaling, `orders` keeps the exact same `billing.Invoicer` interface — you only swap the wiring in `main.go` to an HTTP/gRPC client or an outbox event publisher.

### A checkout saga: local steps and compensations

Once `Orders`, `Inventory` and `Payments` each own their own database, a checkout workflow cannot use one SQL transaction. With an **orchestrated saga** (driven by an `OrderSaga` coordinator with a durable state table):

| Step | Service | Local transaction | Compensating action (if a later step fails) |
|---|---|---|---|
| 1 | Orders | Insert order with status `PENDING` (semantic lock) | Update order status to `CANCELLED` |
| 2 | Inventory | Reserve stock for `order_id` (idempotent key) | Release stock reservation for `order_id` |
| 3 | Payments | Charge card using `order_id` as idempotency key | Refund charge (if a step after payment fails) |
| 4 | Orders | Update order status to `CONFIRMED` + write outbox event | *(Pivot point passed — forward recovery / retry only)* |

Notice two details interviewers look for:

- **Every step and every compensation must be idempotent.** If the orchestrator crashes after calling Inventory and retries step 2 on restart, Inventory must not reserve stock twice.
- **Compensations are retried until they succeed** (they cannot simply abort and leave stock locked forever), and steps *after* the pivot point (like sending a confirmation email) retry forward rather than rolling back a completed charge.

### Quick interview decision checklist

When asked "monolith or microservices?" in a system design interview, walk through four questions before picking:

1. **How many teams and engineers are working on this?** Under ~20–30 engineers (1–3 teams), a modular monolith almost always wins on velocity.
2. **Are domain boundaries already stable?** If the product is still changing shape, keep boundaries in code until they settle.
3. **Is there a specific scaling, hardware or isolation bottleneck?** If only one subsystem hurts (e.g., media processing, webhooks, ML inference), extract *just that one service* and keep the core as a modular monolith.
4. **Does the team have the operational foundation?** Automated CI/CD, container orchestration, centralized logs, metrics and distributed tracing are prerequisites *before* running many services in production.

## Pitfalls

- **Building a distributed monolith.** Splitting one codebase into 10 services that still share a database, share mutable domain models, or must be deployed in lockstep gives you all the pain of microservices and none of the independence.
- **Premature microservices.** Starting a 5-person product with 12 services burns engineering time on boilerplate, network debugging and schema churn before the business boundaries are even understood.
- **Sharing a database across microservices.** Letting Service B `SELECT` or `JOIN` directly against Service A's tables silently couples their schemas: Service A can no longer migrate a column without breaking Service B.
- **Splitting by database table (nano-services).** Creating a `UserService`, `AddressService` and `OrderItemService` per entity produces chatty RPC waterfalls and moves the N+1 problem onto the network. Split around cohesive business capabilities instead.
- **Deep synchronous call chains.** Chaining `A → B → C → D → E` over HTTP/gRPC multiplies failure probability and tail latency. Flatten the call graph, cache read data, or decouple non-blocking steps with a message broker.
- **Big-bang rewrites.** Trying to rewrite an entire working monolith into microservices in parallel stalls product delivery for months and usually fails at cutover. Use the Strangler Fig pattern to migrate one seam at a time.
- **Breaking contracts without expand-and-contract.** Renaming a JSON field or changing an event payload in one release breaks every service that hasn't deployed yet. Always keep old and new shapes working together during rollouts.
- **Using 2PC across services.** Distributed two-phase commit holds database locks across network calls and wedges when a coordinator fails. Use local transactions, transactional outboxes, sagas and idempotent consumers instead.

## Self-check

1. What is the difference between a **traditional monolith**, a **modular monolith** and a **distributed monolith**?
2. A 6-engineer startup is building a new e-commerce backend and wants to start with 8 microservices "so it scales later." What do you recommend and why?
3. How do **microservices** differ from classic **SOA**?
4. Your monolith's PDF export feature occasionally spikes memory and crashes the server, taking down checkout and login. Would you rewrite the whole system as microservices? What would you do instead?
5. You split `Orders`, `Inventory` and `Payments` into separate services, each with its own PostgreSQL database. Why can't you wrap checkout in a single ACID transaction anymore, and how do you keep data consistent when Payment fails after Inventory reserved stock?
6. Compare **choreography** and **orchestration** for implementing a saga. When would you choose one over the other?
7. In the monolith, `GET /orders` joined `orders`, `customers` and `products` in one SQL query. After splitting them into three services, how can you serve that screen, and what are the trade-offs of each approach?
8. A user request synchronously calls 5 microservices in sequence (`A → B → C → D → E`), and each service has 99% availability. Roughly what is the availability of the request, and how do you fix this architecture?
9. You need to extract a `Billing` module (code and tables) out of a live monolith with zero downtime. Walk through the steps you would take.

<details>
<summary>Answers</summary>

1. A **traditional monolith** is one deployable unit with loose internal boundaries where any layer or feature can reach into any other's code and database tables. A **modular monolith** is still one deployable unit, but enforces strict business module boundaries (explicit interfaces, private internals, module-owned tables/schemas) so code stays clean without network overhead. A **distributed monolith** is the worst of both worlds: multiple separately deployed services that remain tightly coupled (shared database, lockstep deploys, synchronous chains), paying the operational cost of distribution without gaining independent deploys or fault isolation.
2. Recommend a **modular monolith** ("Monolith First"). With 6 engineers, domain boundaries are still evolving and refactoring inside one process is far cheaper than refactoring across 8 services and 8 databases. A modular monolith gives local ACID transactions, simple local debugging, one CI/CD pipeline and zero network hops, and can easily scale horizontally with stateless replicas and read replicas. Keep internal module boundaries clean so individual services can be extracted later if real bottlenecks appear.
3. Classic **SOA** typically used coarser enterprise services integrated through a central **Enterprise Service Bus (ESB)** that handled routing, transformation and orchestration ("smart pipes, dumb endpoints") and frequently shared a central database or canonical data model. **Microservices** use **smart endpoints and dumb pipes** (business logic stays inside services; transport is lightweight HTTP/gRPC or simple message brokers), enforce **database per service** for schema independence, and optimize for small autonomous teams deploying independently.
4. No — don't rewrite the whole app. Extract **only** the PDF export workload into a separate worker/service triggered asynchronously via a message queue (or outbox), with its own memory limits and autoscaling. That isolates the OOM blast radius and lets you scale exports independently while keeping checkout, login and the rest of the core domain simple inside the modular monolith.
5. Each service owns a separate database, and traditional distributed transactions (2PC/XA) hold locks across network calls, stall if the coordinator fails and don't span external APIs. Instead, use a **saga** backed by local transactions, a **transactional outbox** and **idempotent** handlers: Orders creates a `PENDING` order, Inventory reserves stock (keyed by `order_id`), and Payments attempts the charge. When Payments fails, the saga triggers **compensating transactions** — Inventory releases the reservation and Orders marks the order `CANCELLED` — retrying compensations until they succeed.
6. In **choreography**, services emit domain events and react to each other with no central controller: it stays decoupled and lightweight for simple 2–3 step flows, but becomes hard to trace and reason about as branches and failure paths multiply. In **orchestration**, a central saga orchestrator sends explicit commands and manages retries and compensations: it gives clear end-to-end visibility for complex 4+ step workflows like checkout or payouts, as long as you keep business rules inside the participating services rather than bloating the orchestrator.
7. Two options: **(1) API composition** — a gateway or BFF calls `Orders`, `Customers` and `Products` in parallel and combines the JSON in memory. It's simple and reads fresh data, but latency equals the slowest service, a downstream outage hurts the page, and sorting/filtering across large sets doesn't scale well. **(2) Event-fed read model (CQRS)** — the order-view service subscribes to customer and product change events and maintains a local denormalised read table. Queries stay fast, single-DB and resilient to downstream outages, at the cost of eventual consistency and maintaining the projection and backfill pipeline.
8. Combined availability is roughly `0.99^5 ≈ 95.1%` (almost 5× the error rate of a single service), and tail latency compounds across every hop. Fix it by flattening the call graph (avoid chaining calls deeper than 1–2 hops), decoupling non-blocking work onto async message brokers, caching or keeping local read models for reference data, and pairing any remaining synchronous calls with strict timeouts, circuit breakers and graceful fallbacks.
9. Use the **Strangler Fig** approach and split data carefully: (1) put a routing facade/API gateway in front of the monolith if one isn't there; (2) inside the monolith, break all cross-module SQL joins and foreign keys touching Billing tables so other modules talk to Billing only through an internal interface; (3) stand up the new Billing service with its own database and backfill + continuously sync data from the monolith (e.g., via outbox/CDC); (4) route Billing **reads** to the new service first (optionally shadowing responses to verify parity); (5) switch **writes** to the new service via the gateway while keeping contracts backward compatible; (6) once stable, stop the sync and remove the old Billing code and tables from the monolith.

</details>

## Related

- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): why local ACID transactions work inside a monolith but don't cross service databases, and how sagas and idempotency fill the gap.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): async decoupling, event-driven communication, idempotent consumers and the transactional outbox.
- [REST](../02-apis/rest.md): backward-compatible API contracts, versioning and idempotency keys between services.
- [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md): the database-per-service rule and polyglot persistence when each service picks its own store.
- [Database design patterns: SQL and NoSQL](../17-nosql-databases/database-design-patterns.md): CQRS read models, transactional outbox and avoiding cross-service joins.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): centralized structured logs, RED metrics and distributed tracing required once calls cross service boundaries.
- [Circuit breakers](../18-building-for-scale/circuit-breakers.md): timeouts, retries with jitter, bulkheads and fail-fast protection against cascading failures across microservices.
- [Container orchestration](../../devops/15-container-orchestration/container-orchestration.md): deploying, scaling and managing fleets of independent services in production.
- [CI/CD basics](../../devops/11-ci-cd-tools/ci-cd-basics.md): automated pipelines, independent service deploys and expand-and-contract rollouts needed before splitting a monolith.
- Service mesh (this section, not written yet): moving mTLS, retries, traffic routing and observability into sidecar proxies.
- Serverless and Twelve-factor apps (this section, not written yet): alternative deployment models and operational habits for independent services.
- [Scaling from one server to millions of users](../../system-design/01-foundations/scaling-from-one-server-to-millions-of-users.md): splitting a growing web tier into services.
- [Concurrency, transactions and data consistency](../19-interview-questions/concurrency-and-data-consistency.md): senior interview scenarios on sagas, compensating transactions and outboxes across services.

## References

- [Microservices (James Lewis and Martin Fowler)](https://martinfowler.com/articles/microservices.html): the foundational definition of microservices, smart endpoints and dumb pipes, decentralized data management and how microservices differ from SOA.
- [MonolithFirst (Martin Fowler)](https://martinfowler.com/bliki/MonolithFirst.html) and [MicroservicePremium (Martin Fowler)](https://martinfowler.com/bliki/MicroservicePremium.html): why new systems should usually start as a monolith and when the operational cost of microservices pays off.
- [BoundedContext (Martin Fowler)](https://martinfowler.com/bliki/BoundedContext.html) and [StranglerFigApplication (Martin Fowler)](https://martinfowler.com/bliki/StranglerFigApplication.html): finding clean domain boundaries and replacing legacy monolith functionality incrementally.
- Chris Richardson (microservices.io): [Monolithic architecture](https://microservices.io/patterns/monolithic.html), [Microservice architecture](https://microservices.io/patterns/microservices.html), [Database per service](https://microservices.io/patterns/data/database-per-service.html), [Saga](https://microservices.io/patterns/data/saga.html) and [Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html).
- Microsoft Azure Architecture Center: [Microservices architecture style](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices), [Saga design pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga) and [Strangler Fig pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig).
- [Implementing Microservices on AWS (AWS Whitepaper)](https://docs.aws.amazon.com/whitepapers/latest/microservices-on-aws/welcome.html): API-driven and event-driven microservice patterns, operational overhead and migration considerations.
