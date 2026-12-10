---
title: 04 Caching
track: backend
roadmap: https://roadmap.sh/backend
---

# 04 Caching

Once an API handles real traffic, hitting the database for every read quickly becomes the bottleneck. This section covers how caching works from first principles — patterns, invalidation trade-offs, TTLs, eviction and stampede protection — followed by HTTP caching across browsers and CDNs, and server-side caching with Redis and Memcached.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### Caching

| Concept | Status | In one line |
|---|---|---|
| [Caching basics](caching-basics.md) | ✅ approved | Caching layers, read/write patterns, invalidation races, TTLs, eviction policies and stampede/penetration/avalanche mitigation |
| HTTP caching | ⬜ not-started | `Cache-Control`, `ETag`, `304 Not Modified` and shared browser, proxy and CDN caches |

### Server Side

| Concept | Status | In one line |
|---|---|---|
| Server-side caching: Redis and Memcached | ⬜ not-started | Comparing Redis and Memcached internals, data structures, memory management, persistence and sharding |

Suggested reading order: caching basics → HTTP caching → server-side caching: Redis and Memcached.

## Before this section

- [02 APIs](../02-apis/): the `GET` endpoints and response headers that caching speeds up.
- [03 Authentication](../03-authentication/): keeping user-scoped and authenticated responses isolated from shared caches.
- [HTTP](../../basics/01-internet/http.md): status codes and headers that HTTP caching builds on.

## After this section

- 05 Web Servers (not written yet): reverse proxies and edge caching in NGINX, Apache and Caddy.
- [18 Building for Scale](../18-building-for-scale/): observability, rate limiting and resilience patterns that protect backends alongside caching.
