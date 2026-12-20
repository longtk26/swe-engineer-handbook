---
title: REST
track: backend
section: 02-apis
group: API Styles
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-06
---

# REST

> **TL;DR:** REST is a style for designing APIs around **resources**: things with their own URL, such as `/datasets/42`, that clients read and change with the standard HTTP methods. The server keeps no session state between requests, responses say whether they can be cached, and the same few rules apply to every resource. A good REST API is mostly about consistent choices: nouns in URLs, the right method and status code, safe retries, pagination, versioning and one error format.

## Why it matters

Most public and internal web APIs are REST over HTTP with JSON bodies, so designing one is a core backend skill. The choices you make on day one (URL shapes, error format, pagination, versioning) are hard to change once clients depend on them. Interviews test exactly those choices: "design the API for X", "PUT or PATCH?", "how do you make this safe to retry?", "how would you page through ten million rows?", and "when would you pick GraphQL or gRPC instead?".

## How it works

### The constraints

REST (Representational State Transfer) comes from Roy Fielding's 2000 PhD thesis. It is a set of constraints, not a protocol or a standard:

| Constraint | What it means | What you get |
|---|---|---|
| Client-server | The client handles the user interface; the server handles data and rules | Each side can change on its own |
| Stateless | Every request carries everything needed to handle it (including the auth token); the server keeps no per-client session between requests | Any server instance can answer any request, so scaling out is easy |
| Cacheable | Responses say whether, and for how long, they can be reused | Fewer requests reach the server |
| Uniform interface | Every resource is used the same way: a URL to name it, standard methods to act on it, self-describing messages | Clients and tools work with any resource without special code |
| Layered system | A client can't tell if it talks to the server or to a proxy, cache or load balancer in between | You can add gateways and CDNs freely |
| Code on demand (optional) | The server may send code for the client to run | Rarely used in APIs |

The uniform interface has a fourth, often skipped part: **hypermedia** (HATEOAS, "hypermedia as the engine of application state"). Responses include links that tell the client what it can do next, like a web page does. Most real-world "REST" APIs leave it out and document their URLs instead; strictly they are "HTTP JSON APIs in REST style", and that's fine to say in an interview.

### Resources and URLs

A **resource** is any thing the API exposes: a dataset, a labeling job, a user. A **collection** is a list of resources of one type. URLs name them with nouns; the HTTP method says what to do.

| URL | What it names |
|---|---|
| `/datasets` | The collection of datasets |
| `/datasets/42` | One dataset |
| `/datasets/42/items` | The items inside dataset 42 (a sub-collection) |
| `/datasets/42/items/7` | One item in it |

Conventions most APIs follow:

- **Plural nouns, no verbs:** `POST /datasets`, not `POST /createDataset`.
- **Shallow nesting:** nest only where the child can't exist without the parent, and stop at one or two levels. `/items/7` on its own is often easier than `/projects/1/datasets/42/items/7`.
- **IDs the server picks** for new resources, returned in the response.
- **Actions that aren't create, read, update or delete** become a `POST` on a sub-resource or custom verb: `POST /jobs/9/cancel` or `POST /jobs/9:cancel`. Use them rarely, but don't twist a real action into a fake update.
- **Resources are not tables.** Design them around what clients need, not your database schema; one resource may join several tables, and a table may never be exposed.

### Methods and status codes

Each method has a fixed meaning (see [HTTP](../../basics/01-internet/http.md) for the full lists):

| Action | Request | Success response |
|---|---|---|
| List | `GET /datasets?limit=50` | `200` with a page of items |
| Read | `GET /datasets/42` | `200`, or `404` if it doesn't exist |
| Create | `POST /datasets` with a body | `201 Created`, a `Location: /datasets/42` header and the new resource |
| Replace | `PUT /datasets/42` with the full resource | `200` with the result, or `204 No Content` |
| Update part | `PATCH /datasets/42` with only the changed fields | `200` with the result |
| Delete | `DELETE /datasets/42` | `204`; a repeat gets `404` (or `204`) but changes nothing |
| Start slow work | `POST /datasets/42/exports` | `202 Accepted` with a link to check progress |

The error codes you'll pick from most: `400` (malformed request), `401` (not logged in), `403` (not allowed), `404` (no such resource), `409` (conflicts with current state, such as a duplicate name), `412` (a precondition such as `If-Match` failed), `422` (well-formed but invalid values), `429` (too many requests) and `5xx` (the server's fault). Never return `200` with an error in the body: clients, proxies and monitoring all read the status code.

### PUT vs PATCH

- **`PUT` replaces** the whole resource with the body. Fields you leave out are reset or removed. Sending the same `PUT` twice has the same result as once, so it is **idempotent** and safe to retry.
- **`PATCH` changes part** of it. The most common format is JSON Merge Patch (`Content-Type: application/merge-patch+json`): send only the fields to change, and `null` to remove one. `PATCH` isn't guaranteed to be idempotent (think "add 1 to the counter"), though a merge patch that sets values is in practice.

### Safe retries and idempotency keys

Networks fail after the server has done the work but before the client sees the answer. The client then can't know if its request happened. `GET`, `PUT` and `DELETE` are idempotent, so the client can simply retry. `POST` is not: retrying "create a payment" or "start a training job" can do it twice.

The fix is an **idempotency key**:

1. The client generates a unique key (a random UUID) per logical operation and sends it in a header, e.g. `Idempotency-Key: 5f1c…`.
2. The server stores the key with the response of the first request that used it.
3. A retry with the same key gets the stored response back; the work isn't repeated.
4. Reusing the key with a different body is an error, and keys expire after a while (Stripe may prune them once they are 24 hours old).

The key must be stored atomically with the work (in the same database transaction, or with a unique constraint), or two concurrent retries can both get through.

### Pagination

Never return an unbounded list. Two common ways to page:

| | Offset | Cursor (keyset) |
|---|---|---|
| Request | `?limit=50&offset=1000` | `?limit=50&cursor=eyJpZCI6MTA1MH0` |
| How the server finds the page | Skips `offset` rows, then reads 50 | Reads 50 rows after the last seen sort key (`WHERE id > 1050 ORDER BY id LIMIT 50`), using an index |
| Speed on deep pages | Gets slower: the database still walks every skipped row | Stays fast at any depth |
| Rows added or deleted while paging | Items get skipped or shown twice | Stable |
| Jump to page 37 | Yes | No, only next (and sometimes previous) |

The response carries the next cursor, e.g. `"nextCursor": "eyJpZCI6MTEwMH0"`, empty on the last page. Make cursors **opaque** (encoded or signed) so clients can't build their own and you can change what's inside. Use offset for small admin tables where jumping to a page matters; use cursors for large or fast-changing collections and for anything a machine will page through to the end.

Filtering and sorting go in the query string too: `GET /items?status=labeled&sort=-createdAt&limit=100`. Only allow sorting on indexed fields, or one request can scan a whole table.

### Long-running operations

Some work takes minutes or hours: an export, a batch inference run, a model training job. Holding an HTTP request open that long breaks on timeouts at every layer. Instead:

1. `POST /datasets/42/exports` validates the request, queues the work and returns `202 Accepted` with the operation's URL (in `Location` or the body): `/operations/op_81`.
2. The client polls `GET /operations/op_81`, which returns a status such as `queued`, `running`, `succeeded` or `failed`, plus progress. A `Retry-After` header suggests how long to wait between polls.
3. When it succeeds, the operation points to the result (`/exports/17` or a download URL). The client can also register a **webhook** to be called when it finishes, instead of polling.

The operation is itself a resource: it can be listed, read and often cancelled (`POST /operations/op_81:cancel`).

### Versioning and compatibility

Once clients depend on a response shape, you can't change it freely.

- **Safe (additive) changes:** new endpoints, new optional request fields, new response fields. Clients must ignore fields they don't know.
- **Breaking changes:** removing or renaming a field, changing a type or meaning, making an optional field required, changing a status code or default.

Breaking changes need a new version. Common places to put it:

| Where | Example | Notes |
|---|---|---|
| URL path | `/v1/datasets` | Most common and easiest to see, route and cache |
| Query parameter | `?api-version=2024-10-01` | Date-based versions (Azure style) |
| Header | `Api-Version: 2` or a vendor media type in `Accept` | Clean URLs, but harder to test in a browser |

Run old and new versions side by side, announce a deprecation date, and track which clients still call the old one before removing it.

### Errors

Use one error body for every endpoint so clients can handle errors in one place. RFC 9457 ("Problem Details for HTTP APIs") defines a standard shape with media type `application/problem+json` and the fields `type`, `title`, `status`, `detail` and `instance`. Many APIs use their own shape instead, such as `{"code": "DATASET_NOT_FOUND", "message": "..."}`. Either way: a stable machine-readable code, a human message, per-field details for validation errors, and never a stack trace or SQL error.

### Concurrent updates

Two clients read dataset 42, both edit it, both save: the second save silently wipes out the first (a **lost update**). Prevent it with **optimistic concurrency**:

1. `GET /datasets/42` returns an `ETag` header, a version tag for the current state, such as `"v7"`.
2. The client sends its change with `If-Match: "v7"`.
3. If someone changed it since, the ETag is now `"v8"`, the server rejects the write with `412 Precondition Failed`, and the client reloads and tries again.

The same `ETag` lets clients revalidate a cached `GET` with `If-None-Match` and get a body-less `304 Not Modified` when nothing changed.

### Rate limiting

Protect the API with per-client limits. When a client goes over, return `429 Too Many Requests` with a `Retry-After` header, and many APIs also send the remaining quota in headers so clients can slow down before hitting it.

### REST, GraphQL and gRPC

| | REST | GraphQL | gRPC |
|---|---|---|---|
| Shape | Many URLs, one per resource | One endpoint; the client sends a query naming the exact fields it wants | Typed remote functions defined in `.proto` files |
| Data format | Usually JSON | JSON | Protocol Buffers (binary) over HTTP/2 |
| Fetching | Fixed response per endpoint: can return too much, or need several calls | Exactly the fields asked for, across related objects, in one request | Fixed messages per method; supports streaming both ways |
| HTTP caching | Works out of the box for `GET` | Hard: most queries are `POST` to one URL | Not applicable |
| Best for | Public APIs, simple CRUD, anything browsers and `curl` should reach easily | Rich UIs reading nested, related data; many client types with different needs | Fast service-to-service calls inside a system |

The choice isn't exclusive: many systems use REST or GraphQL at the edge and gRPC between internal services.

## In practice

Creating a resource, with an idempotency key so the client can retry safely:

```http
POST /v1/datasets HTTP/1.1
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json
Idempotency-Key: 3b9a6a4e-8f1d-4c1e-9a52-7a0f2f6c1d3b

{"name": "street-signs", "mediaType": "image"}
```

```http
HTTP/1.1 201 Created
Location: /v1/datasets/42
ETag: "v1"
Content-Type: application/json

{"id": "42", "name": "street-signs", "mediaType": "image", "itemCount": 0, "createdAt": "2026-12-06T09:12:00Z"}
```

Starting a long export and checking on it:

```http
POST /v1/datasets/42/exports HTTP/1.1
Content-Type: application/json

{"format": "jsonl"}
```

```http
HTTP/1.1 202 Accepted
Location: /v1/operations/op_81
Retry-After: 5

{"id": "op_81", "status": "queued"}
```

A validation error in RFC 9457 form:

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation",
  "title": "Invalid request",
  "status": 422,
  "detail": "mediaType must be one of: image, text, video",
  "instance": "/v1/datasets"
}
```

The routes for these resources in a Go [Gin](https://gin-gonic.com/en/docs/) router: one group per version, nouns in paths, and the method choosing the action:

```go
func (r *DatasetRouter) Register(engine *gin.Engine) {
	v1 := engine.Group("/v1", middlewares.RequireAuth(r.verifier))

	datasets := v1.Group("/datasets")
	{
		datasets.GET("", r.presenter.List)          // ?limit=&cursor=
		datasets.POST("", r.presenter.Create)       // 201 + Location
		datasets.GET("/:id", r.presenter.Get)
		datasets.PATCH("/:id", r.presenter.Update)  // honours If-Match
		datasets.DELETE("/:id", r.presenter.Delete) // 204
		datasets.POST("/:id/exports", r.presenter.StartExport) // 202
	}

	v1.GET("/operations/:id", r.presenter.GetOperation)
}
```

**Design checklist** for an interview question like "design the API for X":

1. List the resources (nouns) and how they relate; decide which are sub-collections.
2. Map each use case to a method and URL, with request and response bodies and status codes.
3. Mark which calls are slow (operation resources) and which `POST`s need idempotency keys.
4. Pick pagination, filtering and sorting for every list.
5. Decide on auth, rate limits, the error format and the versioning scheme.
6. Say what you'd add later (webhooks, bulk endpoints, an OpenAPI spec) and what trade-offs you made.

## Pitfalls

- **Verbs in URLs and RPC over `POST`.** `POST /getDataset` throws away caching and the meaning of methods. Use nouns and let the method be the verb; keep custom actions for real actions such as cancel.
- **`200` for errors.** A `200` with `{"error": ...}` hides failures from clients, retries and monitoring. Use the right 4xx or 5xx.
- **Retrying `POST` without an idempotency key.** Client libraries and gateways retry on timeouts; without a key, that creates duplicates.
- **Offset pagination on big tables.** Deep pages get slow and items shift between pages. Use cursors for large or changing data.
- **Exposing the database schema.** Column names and internal IDs leak into the contract, and every migration becomes a breaking change. Map to response types on purpose.
- **Breaking clients by accident.** Renaming a field or tightening validation is a breaking change, even if it looks small. Treat the response shape as a contract and version breaking changes.
- **Doing slow work inside the request.** A request that runs for minutes hits load balancer and client timeouts and gets retried. Return `202` and an operation to poll.

## Self-check

1. What makes an API "stateless" in REST, and why does it make scaling easier?
2. A client times out while calling `POST /payments` and retries. How do you make sure the customer isn't charged twice?
3. You expose 50 million labeled items. Why is `?offset=` a poor choice, and what would you use instead?
4. When do you use `PUT` and when `PATCH`? Which is idempotent?
5. A batch inference request takes 20 minutes. How should the API handle it?
6. You want to rename the `name` field to `title`. Is that a breaking change, and how would you ship it?
7. Two users edit the same resource at the same time. How does the API stop one from silently overwriting the other?
8. When would you choose GraphQL over REST, and what do you give up?

<details>
<summary>Answers</summary>

1. The server keeps no session for the client between requests: each request carries its own auth token and all the context needed. Any server instance can handle any request, so you add instances behind a load balancer without sticky sessions or shared session storage.
2. The client sends an `Idempotency-Key` header with a unique value for that payment and reuses it on the retry. The server stores the key with the first result, atomically with the work, and returns the stored result for repeats instead of charging again.
3. The database still reads and throws away every skipped row, so deep pages get slower and slower, and inserts or deletes during paging make items repeat or go missing. Use cursor (keyset) pagination: return an opaque cursor holding the last sort key, and query `WHERE id > :last ORDER BY id LIMIT n` on an index.
4. `PUT` replaces the whole resource with the body; `PATCH` changes only the fields sent. `PUT` is idempotent by definition; `PATCH` isn't guaranteed to be, though a merge patch that only sets values behaves idempotently.
5. Return `202 Accepted` right away with the URL of an operation resource. The client polls it (guided by `Retry-After`) or gets a webhook, and the finished operation links to the result. The work runs in a background worker, not inside the request.
6. Yes: existing clients read `name` and would break. Add `title` alongside `name`, mark `name` deprecated, and remove it only in a new version (e.g. `/v2`) after clients have moved, tracking who still uses the old field.
7. Optimistic concurrency: `GET` returns an `ETag`, the update sends `If-Match` with it, and if the resource changed in between, the server answers `412 Precondition Failed` so the client reloads and reapplies its change.
8. When clients need different, nested slices of related data (for example a rich UI showing projects, datasets and labels together) and you want one round trip and no over-fetching. You give up simple HTTP caching by URL, get harder rate limiting (one query can be very expensive), and must guard against costly or deeply nested queries and N+1 database calls in resolvers.

</details>

## Related

- [HTTP](../../basics/01-internet/http.md): the methods, status codes and headers REST is built on.
- [The N+1 problem](../01-relational-databases/n-plus-one-problem.md): what happens when an endpoint loads related data one row at a time.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): storing an idempotency key in the same transaction as the work, and other ways to get exactly-once effects.
- [OWASP Top 10 for backends](../06-web-security/owasp-top-10-for-backends.md): object-level authorization, mass assignment, safe error responses and other API security risks.
- [CI/CD basics](../../devops/11-ci-cd-tools/ci-cd-basics.md): backward-compatible API changes, expand-and-contract rollouts and automated integration tests in deployment pipelines.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): recording RED metrics, structured request logs and W3C trace headers on API endpoints.
- [Throttling and rate limiting](../18-building-for-scale/throttling-and-rate-limiting.md): rate-limiting algorithms, distributed enforcement, `429` / `Retry-After` / `RateLimit` headers and preventing retry storms.
- [Circuit breakers](../18-building-for-scale/circuit-breakers.md): safe retries with idempotency keys, timeouts, `503 Service Unavailable` fail-fast responses and `202 Accepted` async fallbacks.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): backward-compatible API contracts, versioning and API gateways between services.
- GraphQL, gRPC and API styles compared (this section, not written yet): the alternatives in depth.
- OpenAPI specifications (this section, not written yet): describing a REST API in a machine-readable file.
- [Authentication basics: passwords, sessions and tokens](../03-authentication/authentication-basics.md): sessions, cookie flags, bearer tokens and `Authorization` headers.
- JWT (section 03, not written yet): the self-contained token format often carried in `Authorization: Bearer`.
- [Caching basics](../04-caching/caching-basics.md): caching patterns, invalidation trade-offs, TTLs and stampede mitigation behind read endpoints.
- HTTP caching (section 04, not written yet): `Cache-Control`, `ETag` and `304` in depth.
- [Fresher basics mid-level engineers forget](../19-interview-questions/fresher-basics-mid-engineers-forget.md): interview warm-ups on `PUT` vs `PATCH`, idempotency and status codes (`401`/`403`, `409`/`422`).
- [APIs, caching and scaling traps](../19-interview-questions/apis-caching-and-scaling-traps.md): senior interview scenarios on `Idempotency-Key` storage, retries and payload mismatches.

## References

- [Architectural Styles and the Design of Network-based Software Architectures, Chapter 5: REST (Roy Fielding)](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm): the original definition and its constraints.
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110): methods, status codes, idempotency and conditional requests.
- [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457): a standard error body format.
- [AIP-121: Resource-oriented design (Google)](https://google.aip.dev/121): resources, collections, standard and custom methods.
- [AIP-158: Pagination (Google)](https://google.aip.dev/158): page tokens and why they should be opaque.
- [Microsoft Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md): versioning, long-running operations and JSON Merge Patch in a large real API.
- [Idempotent requests (Stripe API)](https://docs.stripe.com/api/idempotent_requests): how a production API implements idempotency keys.
- [If-Match (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match): conditional updates with ETags and `412`.
- [Learn GraphQL (graphql.org)](https://graphql.org/learn/): the main alternative for client-shaped queries.
- [Parameters in path (Gin)](https://gin-gonic.com/en/docs/routing/param-in-path/): the `:id` route parameters used in the example.
