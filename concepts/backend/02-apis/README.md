---
title: 02 APIs
track: backend
roadmap: https://roadmap.sh/backend
---

# 02 APIs

An API is how clients, and other services, read and change the data a backend stores. This section covers the main styles (REST, GraphQL and gRPC), how they compare, and how to describe an API in a spec. It comes right after databases because an API is the layer that exposes that data to the outside.

## Concepts

Grouped as on the roadmap.

### API Styles

| Concept | Status | In one line |
|---|---|---|
| [REST](rest.md) | ✅ approved | Resources at URLs, standard methods and status codes, plus the design choices (pagination, idempotency, versioning, errors) that make an API easy to use |
| GraphQL | ⬜ not-started | One endpoint where the client asks for exactly the fields it needs |
| gRPC | ⬜ not-started | Typed remote calls with Protocol Buffers over HTTP/2 |
| API styles compared | ⬜ not-started | REST, GraphQL, gRPC, JSON APIs and SOAP side by side |

### Learn about APIs

| Concept | Status | In one line |
|---|---|---|
| OpenAPI specifications | ⬜ not-started | Describing a REST API in a machine-readable file |

Suggested reading order: REST → GraphQL → gRPC → API styles compared → OpenAPI specifications.

## Before this section

- [01 Relational Databases](../01-relational-databases/): the data an API exposes.
- [HTTP](../../basics/01-internet/http.md): the protocol most APIs run on.

## After this section

- 03 Authentication (not written yet): proving who is calling the API.
