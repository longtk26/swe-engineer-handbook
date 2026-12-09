# Mid-level backend interview

2026-12-09 · handbook mode · agy

## Verdict: lean no hire

The candidate shows solid foundational relational database skills—diagnosing N+1 queries, designing composite indexes with column ordering in mind, and explaining Read Committed race conditions with pessimistic and optimistic locking—along with a basic grasp of API idempotency. However, across caching, multi-tenant authentication and authorization, and replication consistency, the answers lacked mid-level production depth and included several risky recommendations such as updating the cache before the database, using a write-back cache for read-after-write consistency, and trusting a client-supplied tenant header before prompting. Skipping the throughput follow-up on database locking also left an important gap in operating concurrent systems under load. Overall, this is a lean no hire for a mid-level backend role today, though focused practice on distributed backend patterns and failure modes could close the gap.

## Strengths

- Clear, structured delivery using concise bullet points to separate root causes, fixes, and trade-offs.
- Strong practical grasp of relational SQL performance, accurately applying EXPLAIN/ANALYZE, batched IN queries, composite index column order, and index write and storage overhead.
- Good baseline intuition for core backend failure scenarios, spotting duplicate POST payment risks, Read Committed race conditions, and replication lag without hints.
- Receptive to interviewer follow-ups, adjusting answers directly when probed on index ordering, tenant header spoofing, and synchronous replication latency.

## To improve

- Distinguish caching and write strategies accurately: confused write-through with eventual consistency, suggested a write-back cache for read-after-write consistency, and recommended updating the cache before the database.
- Go beyond happy-path mechanics to address failure modes and trade-offs proactively, including concurrent idempotency races, availability impacts of synchronous replication, and lock contention across external calls.
- Separate authentication from authorization clearly and avoid trusting client-supplied headers like tenant-id without anchoring access checks to server-verified identity and resource ownership.
- Work through challenging follow-ups from first principles rather than skipping them outright, as happened on the database locking throughput question.

### Q1 · 3/5

> When a mobile client times out waiting for a payment creation endpoint and retries the request, what can go wrong if the endpoint is a plain POST request, and how would you design the API to handle retries safely?

**Good:** Identified the duplicate payment risk on retried POST requests and proposed passing an idempotency key in a request header stored alongside the payment record. Also suggested returning a structured error code so the mobile client can distinguish duplicate requests from unexpected server failures.

**Missing:** Described a check-then-insert flow without atomic persistence or a unique database constraint, leaving a race window if two retries arrive concurrently. Returning 409 Conflict forces the client to handle a duplicate of an already-succeeded payment as an error instead of returning the stored original response, and the answer did not use standard HTTP 4xx versus 5xx status codes to guide client retry behavior.

**Model answer:** Retrying a non-idempotent POST after a timeout can charge the user twice if the server already processed the first request before the connection dropped. To make retries safe, require the client to send an idempotency key header, enforce uniqueness on that key in the database, and persist the key and payment result atomically inside the same transaction. When a duplicate key arrives, return the original stored response rather than creating a new charge or rejecting it with a conflict error. Pair this with consistent HTTP status codes and error payloads so clients retry timeouts and 5xx server errors with backoff while treating 4xx client errors as non-retryable.

**Review:** [rest](../../concepts/backend/02-apis/rest.md), [http](../../concepts/basics/01-internet/http.md)

### Q2 · 4/5

> An endpoint that lists a user's recent orders along with each order's line items became dramatically slower as the table grew, even though each query looks simple. How would you diagnose whether you are hitting an N plus one problem or a missing index, and how would you fix each?

**Good:** Clearly explained the N+1 query pattern and how to eliminate it by batching line-item lookups with an IN query, reducing the endpoint to two queries. Correctly used EXPLAIN and ANALYZE to inspect query execution plans, recognized why column order matters in a composite index on user_id and created_at, and noted both storage and write-overhead downsides of adding indexes.

**Missing:** Relied on inspecting code rather than checking query logs or distributed traces to count queries per request in production, and slightly inverted the N+1 example by describing one order with 50 items as 51 queries rather than 50 orders producing 51 queries. Did not mention eager loading via a JOIN as an alternative or state the general B-tree rule of placing equality columns before range or sort columns.

**Model answer:** Start by checking query logs, ORM instrumentation, or distributed traces to count how many SQL queries a single request runs, which quickly exposes an N+1 loop, and run EXPLAIN ANALYZE on slow queries to verify whether the planner is doing a full table scan instead of an index scan. Fix an N+1 problem by eager loading related line items with a JOIN or a single batched IN query for all retrieved order IDs rather than querying inside a loop. For a missing index, create a composite B-tree index with equality columns before range or sort columns, such as user_id followed by created_at, so the database can filter and order directly from the index. Balance those faster reads against the extra storage and the write overhead incurred on inserts, updates, and deletes.

**Review:** [n plus one problem](../../concepts/backend/01-relational-databases/n-plus-one-problem.md), [database indexes](../../concepts/backend/16-scaling-databases/database-indexes.md)

### Q3 · 2/5

> You are building a multi-tenant web application where an admin needs to revoke a compromised user's access immediately. Would you use server-side sessions or stateless JWTs, and what authorization checks would you still enforce on every request?

**Good:** Recognized that immediate revocation requires server-side state and proposed storing revoked JWT IDs in Redis with a TTL. After follow-up prompts, added resource-level permission checks and verified that the authenticated user belongs to the target tenant rather than blindly accepting the tenant header.

**Missing:** Did not compare the core trade-offs between server-side sessions (instant revocation and fresh permissions vs. per-request store lookups and HttpOnly, Secure, and SameSite cookie settings) and stateless JWTs (local verification vs. staying valid until expiry unless paired with short lifetimes, refresh-token rotation, or a shared-state blocklist). Initially equated authorization with token validity checks and relied on a client-supplied tenant-id header before being prompted on cross-tenant spoofing.

**Model answer:** Server-side sessions stored in Redis or a database are the most direct choice when immediate revocation is required, because deleting the session cuts off access on the next request and ensures fresh permissions, at the cost of a store lookup per request and proper HttpOnly, Secure, and SameSite cookie configuration. Stateless JWTs avoid a lookup during verification, but they remain valid until expiry unless you combine very short lifetimes with refresh-token rotation or add a Redis revocation check that reintroduces shared state. Beyond verifying authentication, every endpoint must enforce tenant-level and object-level authorization derived from the authenticated user's verified tenant membership rather than trusting a client-supplied tenant header. This prevents an authenticated user in one tenant from reading or modifying another tenant's resources.

**Review:** [authentication basics](../../concepts/backend/03-authentication/authentication-basics.md), [owasp top 10 for backends](../../concepts/backend/06-web-security/owasp-top-10-for-backends.md)

### Q4 · 2/5

> Suppose a popular product page uses cache-aside with a fixed five-minute expiration, and every few minutes database CPU spikes hard right as the key expires. Why is that happening, and how would you change your caching strategy to prevent both these spikes and stale writes?

**Good:** Correctly recognized that a burst of concurrent requests hitting the database right after the cache key expires is what causes the CPU spike.

**Missing:** Missed standard cache stampede and avalanche mitigations such as randomized TTL jitter, single-flight request coalescing or locking, and early background refresh. Confused write-through with eventual consistency, suggested adding a queue to batch synchronous page reads, and recommended updating the cache before the database on writes—which risks serving uncommitted or stale data—instead of updating the database first and deleting the cache key.

**Model answer:** When a hot key expires, many concurrent requests miss the cache and query the database at once, causing a cache stampede, and synchronized expirations across many keys trigger a cache avalanche. Mitigate these spikes under cache-aside by adding randomized TTL jitter, using single-flight request coalescing or a per-key lock so only one request queries the database while others wait, or refreshing hot keys asynchronously before expiry. To avoid stale data on writes, update the database first and then delete the cache key so the next read repopulates fresh state instead of risking inconsistent cache entries on failed or racing writes. If lookups for nonexistent IDs can also flood the database, add short-lived negative caching to prevent cache penetration.

**Review:** [caching basics](../../concepts/backend/04-caching/caching-basics.md)

### Q5 · 3/5

> Two concurrent checkout requests try to reserve the last unit of inventory at the same time in a relational database, and both end up succeeding. How can that happen even inside database transactions, and what mechanisms would you use to prevent overselling without hurting throughput?

**Good:** Accurately explained how Read Committed isolation allows two concurrent transactions to both read the remaining inventory as one and oversell. Proposed two sound concurrency controls: pessimistic row locking with SELECT FOR UPDATE and optimistic locking with a version column.

**Missing:** Skipped the follow-up on throughput impacts, missing critical production practices such as keeping transactions short and never holding database locks across external network calls like payment gateways. Also did not mention atomic conditional updates or retry handling for optimistic locking and Serializable conflicts.

**Model answer:** Under default Read Committed isolation, two concurrent transactions can both read the remaining stock as one before either commits, causing a lost update that reserves the last unit twice. You can prevent overselling with an atomic conditional update that decrements stock only when quantity is at least one, pessimistic row locking using SELECT FOR UPDATE, optimistic locking with a version column and retries, or Serializable isolation with retry handling. To avoid hurting throughput during busy checkouts, keep transactions short and never hold database locks while waiting on external network calls such as payment providers. Instead, reserve inventory in a brief transaction and finalize or release it after the external call completes.

**Review:** [transactions and acid](../../concepts/backend/09-more-about-databases/transactions-and-acid.md)

### Q6 · 2/5

> After you add read replicas to take pressure off your primary database, users start reporting that their profile updates vanish when they refresh the page right after saving. What is causing this, and what are the practical ways to solve it?

**Good:** Correctly identified replication lag between the primary and read replicas as the cause of stale profile reads, and recognized that synchronous replication adds latency to write requests.

**Missing:** Missed the availability downside of synchronous replication, where slow or unreachable replicas can block or degrade writes on the primary. Did not propose standard read-after-write solutions for asynchronous replication—such as routing a user's own post-write reads to the primary briefly, reading critical views from the primary, or tracking replication positions—instead suggesting a write-back cache.

**Model answer:** Asynchronous replication introduces replication lag, so a read routed to a replica right after a write to the primary can return stale data and break read-after-write consistency. Synchronous replication avoids stale reads, but it increases write latency and hurts availability whenever a replica is slow or unreachable. Practical fixes that keep writes fast under asynchronous replication include routing a user's own reads to the primary for a short window after a write, serving critical post-write views directly from the primary, or tracking the write's replication position so reads wait for a caught-up replica.

**Review:** [data replication](../../concepts/backend/16-scaling-databases/data-replication.md)

## Next steps

1. Drill caching patterns and failure modes: practice explaining cache-aside stampede and avalanche mitigations (TTL jitter, single-flight locks, early refresh), the update-database-then-delete-cache invalidation order, and the exact difference between write-through and write-back.
1. Practice articulating architectural trade-offs out loud for sessions vs. JWTs (store lookups, cookie security flags, short lifetimes with refresh rotation, and shared revocation state) and async vs. sync replication (write latency, availability, and read-after-write routing patterns).
1. Rehearse end-to-end API and transaction edge cases: trace concurrent payment retries (atomic unique constraint persistence, returning the original stored response, and 4xx vs. 5xx retry semantics) and short inventory transactions that never hold database locks across external network calls.
