---
title: Rate limiter
track: system-design
section: 02-building-blocks
group: Building block
source: System Design Interview, vol. 1, chapter 4
status: draft
last_reviewed:
---

# Rate limiter

> **TL;DR:** A rate limiter sits in the API gateway and checks every request against rules such as "100 writes per minute per API key" before the request reaches the API. The gateway keeps the rules in a local cache and the counters in a shared, sharded in-memory store (Redis), updated with one atomic operation per check, and answers `429 Too Many Requests` with headers that tell the client when to retry. The decision that matters most is where the counters live: one shared store is accurate but adds a network hop to every request, while local counters are fast but let a client exceed its limit once per server.

## Requirements

**Functional**

- "Do we limit on the server, or is this a client-side library?" On the server, in front of our public API.
- "What do we limit by?" Flexible rules: by API key, user ID or IP address, per endpoint. For example 100 write requests per minute per API key, and 5 login attempts per minute per IP.
- "What does a client see when it's limited?" HTTP `429` and headers with the limit, what's left and when to retry.
- "Must the limit be exact?" Login limits are hard: never more than 5. API limits can be soft: a short burst a little over the limit is fine.
- "Is it a separate service, or code inside the API?" Our choice.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 10 million users, up to 100,000 requests per second at peak, spread over about 30 API servers |
| Latency | The check adds at most a couple of milliseconds to a request |
| Availability | A failing rate limiter must not take the API down with it |
| Accuracy | A few percent over the limit for a moment is acceptable for API limits, not for login |
| Memory | Small: counters only, not a copy of every request |

**Out of scope:** network-level flood protection (the CDN or edge firewall drops it before it reaches us), and monthly billing quotas, which are counted from logs, not per request.

## Estimation

| Assumption | Value |
|---|---|
| Peak requests | 100,000 per second |
| Rules checked per request | 2 on average (per key, per endpoint) |
| Clients active in any one minute | 2 million |
| Memory per counter key, with its name and expiry (rule of thumb) | about 100 bytes |
| Simple operations one Redis node handles (rule of thumb, check in a load test) | about 100,000 per second |

- **Counter operations:** 100,000 requests × 2 rules = **200,000 per second** at peak. One Redis node isn't enough: shard the counters over 4 to 8 nodes, which leaves room for growth and for losing a node.
- **Memory:** 2 million clients × 2 rules × 2 counters (current and previous window) × 100 bytes ≈ **800 MB**. It fits in memory easily; the shards are needed for throughput, not size.
- **Why not log every request?** A limit of 1,000 per hour kept as a log stores up to 1,000 timestamps per client instead of two counters. For 2 million clients that's gigabytes, so exact logs are kept only for small, strict limits.

## API and data model

The rate limiter is internal: the gateway calls it, and clients only see the result.

```http
POST /internal/ratelimit/check
{"domain": "public_api", "descriptors": [{"api_key": "k_81f2"}, {"route": "POST /orders"}]}

→ 200 {"allowed": false, "limit": 100, "remaining": 0, "reset_after_s": 23}
```

What the client gets back when it's over the limit:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 23
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
```

Rules are configuration, written as files in a repository and loaded by every gateway:

```yaml
domain: public_api
descriptors:
  - key: route
    value: "POST /orders"
    rate_limit: {unit: minute, requests_per_unit: 100}   # per API key
  - key: route
    value: "POST /login"
    rate_limit: {unit: minute, requests_per_unit: 5}     # per IP
```

| Data | Where | Shape |
|---|---|---|
| Rules | Config repository, cached in each gateway's memory | Domain, the request fields to match, limit and window |
| Counters | Redis cluster, sharded by client key | `rl:{k_81f2}:orders:28473916` → count, with an expiry of two windows |
| Rejections | Metrics and logs | Rule, client, time; for tuning the rules |

## High-level design

![A request passes through the rate limiter in the API gateway, which reads rules from a local cache and updates counters in a sharded Redis cluster, then either forwards it to the API servers or answers 429](diagrams/rate-limiter-architecture.drawio.svg)

The limiter adds one network call per request, to the counter store; the rules never leave the gateway's memory on the request path.

1. A request reaches the API gateway. The gateway identifies the client: the API key from the authenticated request, or the IP address for anonymous endpoints such as login.
2. The rate limiter finds the rules that match the request in its local rules cache.
3. For each rule, it sends one atomic "add one and tell me the result" operation to the Redis shard that owns this client's key.
4. **Under the limit:** the request goes on to the API servers, and the response carries the limit headers.
5. **Over the limit:** the gateway answers `429` with `Retry-After` at once, without touching the API. The rejection is counted in the metrics.
6. **Rule changes** are made in the config repository. A loader in each gateway picks them up within seconds, so no deploy is needed.

## Deep dives

### Where the rate limiter runs

| Option | How it works | Good | Bad |
|---|---|---|---|
| Inside each API server (a library) | Middleware in the app checks before the handler runs | Full control; no extra hop | Every service and language needs it; rejected traffic still reaches the servers |
| In the API gateway | The gateway checks every request before routing it | One place for all services; rejected requests never reach them | Limited to what the gateway supports, unless it can call your own service |
| A separate rate limit service | The gateway (or a sidecar) asks a dedicated service on each request | Rules and counters shared by many gateways and teams; Envoy works this way | One more service to run, scale and keep available |

**Choice:** the gateway, so rejected traffic stops at the edge of our system. It calls a separate rate limit service once several gateways or teams share the same rules; until then, the gateway talks to Redis directly.

### Which algorithm

The algorithms themselves are explained in [Throttling and rate limiting](../../backend/18-building-for-scale/throttling-and-rate-limiting.md). What matters for the design is how they differ in memory and in how they treat bursts:

| Algorithm | Memory per client and rule | Bursts | Fits |
|---|---|---|---|
| Token bucket | Two numbers: tokens left, time of last refill | Allows a burst up to the bucket size | General APIs; most production limiters use it |
| Leaky bucket | A queue of waiting requests | Smooths them out to a steady rate | Protecting a slow downstream system |
| Fixed window counter | One counter | Up to twice the limit across a window boundary | Simple, loose limits |
| Sliding window log | One timestamp per request | Exact | Small, strict limits such as login |
| Sliding window counter | Two counters | Approximate, but close | Large numbers of clients; Cloudflare measured it wrongly allowing or blocking 0.003% of 400 million requests |

**Choice:** a token bucket for the general API, because clients legitimately send short bursts; a sliding window counter for login, because it's strict enough and cheap.

### Keeping counters shared and correct

With 30 API servers and a stateless web tier, one client's requests land on many servers. The counter must be shared, and two servers updating it at the same moment must not both read "99" and both let a request through.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Counters in each server's memory | Each server counts on its own | No network hop | A client can send the limit to every server: 30 times the limit |
| Sticky routing | The load balancer sends each client to the same server | Local counters become correct | Uneven load; breaks when a server is added or fails |
| Shared store, read then write | Read the counter, check it, write it back | Simple | Two requests read the same value: a race that lets extra requests through |
| Shared store, one atomic operation | `INCR` with an expiry, or a Lua script that checks and updates in one step | Correct under any concurrency | One network round trip per check |
| Shared store plus a local allowance | Each server takes a small batch of tokens from the shared store and spends them locally | Far fewer calls to the store | A small overshoot when a server holds unused tokens |

**Choice:** one atomic operation in Redis per check, with the Redis keys spread over shards by client key ([Consistent hashing](consistent-hashing.md) keeps most keys in place when a shard is added). At ten times the traffic, switch the general API to local allowances and keep exact checks for login.

### Running in several regions

If users are served from two regions, each region's gateways are far from the other region's counters. Calling across an ocean on every request would add over 100 ms.

- **A counter store per region,** with the limit split between regions by their share of traffic. Simple and fast; a client who uses both regions can get a little more than the limit.
- **A counter store per region with counts copied across asynchronously.** Closer to the true total, but still eventually consistent: a client can overshoot for the time it takes to copy.

**Choice:** a store per region with the limit split by traffic share, which is good enough for soft API limits. Login limits are per IP, and one IP almost always lands in one region.

### When the limiter fails

If Redis is slow or down, every request waits on it. The gateway needs a short timeout on the check (tens of milliseconds) and a rule for what to do when it times out:

- **Fail open** (let the request through) for the general API: an outage of the limiter shouldn't become an outage of the product. A coarse limit in each gateway's memory still stops the worst floods.
- **Fail closed** (reject) for login and expensive endpoints, where letting everything through is the bigger risk.

A [circuit breaker](../../backend/18-building-for-scale/circuit-breakers.md) stops calling the store for a while once it keeps failing, so the timeouts don't pile up.

## Bottlenecks and trade-offs

- **What breaks first:** a single very busy client's key, which always lands on the same Redis shard. A local allowance for that client, or splitting its key, spreads the load.
- **What fails:** a Redis shard. Its clients fail open on the local fallback until a replica takes over; their counts restart, which briefly allows a little extra traffic.
- **Bad rules:** a typo can block every customer. Roll out new rules in **shadow mode** first: count and log what they would reject without rejecting anything, then switch them on.
- **What to monitor:** rejections per rule (too many means a rule is too strict, too few during an incident means it's too loose), the check's latency, and Redis errors and timeouts.
- **At ten times the scale:** more shards, local allowances for the general API, and a separate rate limit service shared by all gateways.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | What to limit by, hard or soft limits, what a limited client sees, scale. Estimate counter operations per second and memory |
| 2. Propose a high-level design and get buy-in | 10 min | Gateway with the limiter, rules cache, Redis for counters, the 429 response and its headers |
| 3. Deep dive | 25 min | Offer the shared counters first (the race condition and the atomic fix), then the choice of algorithm, then failure handling and several regions |
| 4. Wrap up | 5 min | Hot keys, shadow-mode rollout, monitoring, what changes at ten times the traffic |

## Follow-up questions

1. How would you give paying customers a higher limit than free ones?
2. How do you rate limit messages on a long-lived WebSocket connection, where there's only one HTTP request?
3. What's the difference between limiting at the HTTP level and limiting by IP in the network layer?
4. A partner complains they're being limited even though they "only sent 100 requests". How do you find out what happened?
5. How should a well-behaved client react to a `429`?

<details>
<summary>Answers</summary>

1. Put the plan in the rule's match: the gateway knows the API key's plan from authentication and adds it to the request's fields, and each plan has its own rule (100 per minute for free, 1,000 for paid). No code changes, only configuration.
2. Count messages instead of requests: the server that holds the connection runs a token bucket per connection in memory (the connection lives on one server, so no shared store is needed), and closes or slows the connection when it's exceeded.
3. HTTP-level limiting (layer 7) knows the user, the API key and the endpoint, so the rules can be precise, but each request has already been received and parsed. Network-level limiting by IP (layer 3, for example with firewall rules) is much cheaper and stops floods earlier, but only knows addresses, so it can't tell users behind one shared IP apart.
4. Look at the rejection logs for their key: which rule fired, and when. A burst of 100 requests in one second can break a per-second rule even if the per-minute total is fine; retries or several of their servers sharing one key also multiply the count.
5. Stop, wait for the time in `Retry-After`, then retry with exponential backoff and jitter, so many clients don't come back at the same moment. Cache responses to avoid repeating calls, and spread requests out instead of sending them in bursts.

</details>

## Self-check

1. Why do counters kept in each API server's memory fail as soon as there are several servers behind a load balancer?
2. Two requests from the same client arrive at two servers at the same moment, and the counter is at 99 with a limit of 100. Show how both can get through, and how to prevent it.
3. Why is a token bucket a better default for an API than a fixed window counter?
4. The counter store goes down. What happens to the API with fail open, and with fail closed? Which would you choose for a login endpoint?
5. Why do rules live in each gateway's memory, when counters live in a shared store?

<details>
<summary>Answers</summary>

1. Each server only sees its share of the client's requests, so a client can use the full limit on every server: with 30 servers, 30 times the limit.
2. Both servers read 99, both see that 99 + 1 is within the limit, and both write 100, so 101 requests got through. Make the check and the update one atomic operation in the store: `INCR` returns the new value and the server compares it with the limit, or a Lua script does the check and the update together.
3. A fixed window can let twice the limit through around the boundary between two windows, and it forces clients to wait for the next window even after a short burst. A token bucket allows a burst up to its size and then refills at a steady rate, which matches how real clients behave and keeps the average rate correct.
4. Fail open: requests go through unchecked, so the API keeps working but has no protection beyond a coarse local limit. Fail closed: every request is rejected, so the limiter's outage becomes an API outage. For login, fail closed, because unlimited login attempts are a security risk.
5. Rules change rarely and are the same for everyone, so a copy in each gateway is cheap and removes a network call. Counters change on every request and must be shared by all servers to be correct.

</details>

## Related

- [Throttling and rate limiting](../../backend/18-building-for-scale/throttling-and-rate-limiting.md): the algorithms, the atomic Redis script and the response headers in detail.
- [Consistent hashing](consistent-hashing.md): spreading counter keys over Redis shards.
- [Circuit breakers](../../backend/18-building-for-scale/circuit-breakers.md): failing fast when the counter store is slow.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): the stateless web tier that makes shared counters necessary.
- [A framework for system design interviews](../01-foundations/a-framework-for-system-design-interviews.md): the four steps this page follows.
- [URL shortener](../03-case-studies/url-shortener.md): limiting link creation per user and per IP.
- [Notification system](../03-case-studies/notification-system.md): frequency caps per user and category.
- [News feed](../03-case-studies/news-feed.md): limiting posts per user against spam.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 4: Design a rate limiter.
- [Scaling your API with rate limiters (Stripe engineering blog)](https://stripe.com/blog/rate-limiters): the four kinds of limiters Stripe runs in production, built on token buckets in Redis.
- [How we built rate limiting capable of scaling to millions of domains (Cloudflare blog)](https://blog.cloudflare.com/counting-things-a-lot-of-different-things/): the sliding window counter approximation and how accurate it was on real traffic.
- [Global rate limiting (Envoy docs)](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/other_features/global_rate_limiting): a gateway calling a separate rate limit service, combined with local limits.
- [envoyproxy/ratelimit (GitHub)](https://github.com/envoyproxy/ratelimit): an open-source rate limit service and its YAML rule format with domains and descriptors.
- [INCR (Redis docs)](https://redis.io/docs/latest/commands/incr/): the rate limiter pattern built on an atomic counter with an expiry.
- [RFC 6585: Additional HTTP Status Codes](https://www.rfc-editor.org/rfc/rfc6585): defines `429 Too Many Requests`.
