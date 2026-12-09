# Mid-level backend interview

2026-12-09 · handbook mode · agy

## Transcript

**Interviewer (Q1):** Hi, I'm Alex, and I'll be running your backend interview today. To start, suppose a mobile client times out waiting for a payment creation endpoint and retries the request. What can go wrong if it's a plain POST request, and how would you design the API to handle retries safely?

**You:** We can meet a case that payment creation is duplicated when retrying the request.
To handle this designed API need to cover idempotency. We should add an idempotency id in header to check whether our request has been processed or not.

**Interviewer (Q1):** Okay, got it. On the server side, how would you store and check that key when a retry arrives, and what should the endpoint return to the client?

**You:** - For example: we will have a `payment` table has column `idempotencyId`
- When a retry arrives, we will get the idempotencyId in header and check in database whether it is exist. If yes, refused the request with 409 Conflict status return to the client, if not approved and handle the payment.

**Interviewer (Q1):** Okay, thanks. One last follow-up on this one: how should the API help the mobile client decide which failed requests it should retry and which ones it shouldn't?

**You:** - The API can return an error key in API response such as {err_key: `DUPLICATE_PAYMENT | SOMETHING WAS FAILED`}. If it is duplicated don't need to retry, if it is an uknown case responsed from server, should try again

**Interviewer (Q2):** Okay, thanks, let's move on to the next question. An endpoint listing a user's recent orders and each order's line items became much slower as the table grew, even though every query looks simple. How would you diagnose whether you're hitting an N plus one problem or a missing index, and how would you fix each?

**You:** - Because we have known the reason due to the query list orders. I will check the query to know does it meet query in loop, if each order fetch each own items as a separate request (1 order has 50 items, we will have 51 queries in once) will cause N+1 problem. To fix this just need to get all order ids in one query, use IN keywords to get order items, then we will only have 2 queries instead of redundant query on each order.

- To check missing index or not I need to use the ANALYZE or EXPLAIN in postgres or MySQL to know its execution plan. Need to check how do we write the query, if we find orders by user_id and created_at, we need to create a combined index on these 2 columns.

**Interviewer (Q2):** Got it. When you create that combined index on user ID and created at, does the column order matter, and are there any downsides to adding indexes like that?

**You:** - When creating combined index, order is a matter. Because if we create index with (created_at, user_id) a query with user_id may not met the index but it use full table scan instead.

- The downsides are: Index need more storage to consume, it also affect to INSERT/DELETE/UPDATE query because the index need to be re-updated

**Interviewer (Q3):** Okay, thanks, let's move on to question three. Imagine you're building a multi-tenant web application where an admin needs to revoke a compromised user's access immediately. Would you use server-side sessions or stateless JWTs, and what authorization checks would you still enforce on every request?

**You:** - It depends on initial way that we chose. Both server-side and stateless JWTs work well.
- In case server-side sessions we just simply mark the access_token is revoked, the user will lose the access immediately
- In case stateless JWTs, we can save the token ID in redis, when an admin requesting a revoke request we just simply marked it is revoked status in redis and set a TTL for it
- Authorization checks on every request is the access token is valid, expired or not, revoked or not.

**Interviewer (Q3):** Got it. Once you've confirmed the user's token is valid and not revoked, what else do you need to verify when they try to read or update a specific resource in a multi-tenant app?

**You:** - In a multi-tenant app, first we need to get the tenant-id from the request's header, then route the request to correct database, next we will check their permissions on read/update on specific resource to consider allow or reject the request.

**Interviewer (Q3):** Okay, thanks. What if an authenticated user from tenant A simply sends tenant B's ID in that request header—how do you prevent that?

**You:** - We still have user-id parser from JWT or sessions, simply check user is exist in that tenant or not.

**Interviewer (Q4):** Got it, thanks, let's move on to question four. Suppose a popular product page uses cache-aside with a fixed five-minute expiration, and database CPU spikes hard every time that key expires. Why is that happening, and how would you change your caching strategy to prevent both these spikes and stale writes?

**You:** - If the CPU spikes hard every time that key expires, may we have a large of requests spam to our database lead to high CPU. To end of this, we should use the write-through or write-back. In this case we will always access data from cache and can avoid spike CPU, if system accept eventually design, should use write-through strategy

**Interviewer (Q4):** Okay, got it. If we stick with cache-aside for this product page, how could you stop hundreds of requests from all hitting the database at once when a hot key or a batch of keys expires?

**You:** If we stick with cache-aside, we should add a queue to handle requests by batch, to reduce load on database, our consumer will handle requests under a suitable amount of requests.

**Interviewer (Q4):** Okay, thanks. And what about when a product gets updated—in what order would you update the database and the cache to avoid serving stale data?

**You:** - The order should be cache update first, then database to avoide stale data

**Interviewer (Q5):** Okay, thanks, let's move on to question five. Two concurrent checkout requests try to reserve the last unit of inventory in a relational database at the same time, and both succeed. How can that happen even inside database transactions, and how would you prevent overselling without hurting throughput?

**You:** - This can happen as read level read-committed. If transaction A and B occur concurrently, they will read the last unit is the same value and checkout success for both
- I have 2 ways:
  + We can use SELECT for UPDATE to block another transaction
  + Use the optimistic lock with a column version, at commit step one of transactions will be failed

**Interviewer (Q5):** Got it. In a busy checkout flow, what can cause those locking approaches to hurt throughput, and how would you avoid that?

**You:** (the candidate said nothing / skipped this question)

**Interviewer (Q6):** No problem, let's move on to question six. After adding read replicas to take pressure off your primary database, users report that their profile updates disappear when they refresh right after saving. What's causing that, and what are the practical ways to solve it?

**You:** We will have some reasons causing that
- replicas are not still be synced with primary database, lead to read requests to replicas return old data while user updated their profile.
- We return cache data in profile API, and we have some mistake in invalidate logic.

To solve this add configuration to auto sync data between read replicas and primary to avoid stale data. Fix logic invalidate when user update profile (if this is the case)

**Interviewer (Q6):** Okay, got it. If you make the primary wait for replicas to sync on every write, what trade-offs or downsides does that introduce?

**You:** - The trade-off is a slow write requests, but it ensure our user will not see stale data.

**Interviewer (Q6):** Okay, thanks. If you want to keep replication asynchronous so writes stay fast, how could your backend still ensure users see their own profile updates right after saving?

**You:** - If we choose asynchronous to allow writes stay fast, we should add a cache with write-back strategy. Then users still see their own profile updates right after saving

**Interviewer (Q7):** Got it, thanks, let's move on to question seven. Suppose you're decoupling order processing from email notifications, inventory updates, and analytics using a message broker. When would you choose a work queue versus an event stream, and how would you handle duplicate or out-of-order deliveries in your consumers?
