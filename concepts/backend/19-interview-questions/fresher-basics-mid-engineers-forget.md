---
title: Fresher basics mid-level engineers forget
track: backend
section: 19-interview-questions
group: Fundamentals
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-21
---

# Fresher basics mid-level engineers forget

> **TL;DR:** Years behind ORMs and web frameworks dull the fundamentals interviewers use as warm-ups: SQL execution order and three-valued `NULL` logic, HTTP `PUT` vs `PATCH` and status codes, TCP flow vs congestion control, why process context switches cost more than thread switches, and why hashing is not encryption. Missing a basic question early undermines trust in your senior answers later.

## The problem

A backend engineer with four years of production experience nails a microservices design round, then stumbles in the next interview on three five-minute warm-ups. They explain `WHERE` as running after `SELECT`, claim `WHERE status != 'cancelled'` includes `NULL` rows, and say "decrypt the bcrypt hash with a secret key."

Frameworks hide these mechanics day to day. ORMs build SQL for you, HTTP clients hide TCP windows, and auth libraries hide hashing — until an interviewer strips the abstraction away and asks what happens underneath.

*Which foundational rules from fresher interviews do mid-level engineers most often forget, and what actually happens under the hood?*

## How it works

Five areas account for most "basic" interview slips: SQL semantics, HTTP contracts, TCP controls, OS execution units, and cryptography primitives.

### 1. SQL execution order and `NULL` logic

Engineers write queries starting with `SELECT`, so they forget why a `SELECT` alias fails inside `WHERE` or why `HAVING` filters slower than `WHERE`. The database evaluates clauses in logical order, not written order.

![Logical SQL execution order from FROM and JOIN through WHERE, GROUP BY, HAVING, SELECT, ORDER BY and LIMIT](diagrams/sql-execution-order.drawio.svg)

**In short:** `FROM`, `JOIN` and `WHERE` run before `SELECT` ever computes aliases, and `HAVING` runs only after rows are grouped.

1. **`FROM` / `JOIN`:** assemble the working row set from tables.
2. **`WHERE`:** filter individual rows before grouping (cannot reference `SELECT` aliases).
3. **`GROUP BY`:** bucket surviving rows by group keys.
4. **`HAVING`:** filter aggregated groups (e.g. `COUNT(*) > 5`).
5. **`SELECT` / `DISTINCT`:** compute expressions, aliases and deduplication.
6. **`ORDER BY` / `LIMIT`:** sort the final output and slice rows (`ORDER BY` can see `SELECT` aliases).

**Three-valued `NULL` trap:** in SQL, `NULL` means *unknown*, not a value. Any comparison (`=`, `!=`, `<`, `>`) against `NULL` yields `UNKNOWN`, which `WHERE` drops.

- `WHERE col != 5` on 10 rows (five `NULL`, one `5`, four other numbers) returns **4 rows**, not 9.
- `WHERE id NOT IN (SELECT parent_id FROM items)` returns **0 rows** if the subquery contains even one `NULL`, because `id != NULL` is `UNKNOWN`. Use `NOT EXISTS` or filter `WHERE parent_id IS NOT NULL`.
- `COUNT(*)` counts every row; `COUNT(col)` skips rows where `col` is `NULL`.

### 2. HTTP methods, idempotency and status codes

Many teams treat `PUT` and `PATCH` as interchangeable "update" verbs, or return `401` when they mean `403`. RFC 9110 defines strict contracts that proxies, retries and clients rely on.

| Method | Safe (no state change)? | Idempotent (N calls = 1 call)? | Meaning |
|---|---|---|---|
| `GET`, `HEAD`, `OPTIONS` | Yes | Yes | Read-only; safe to cache and retry freely |
| `PUT` | No | Yes | **Replace the entire resource** at this URI; omitted fields are cleared or rejected |
| `DELETE` | No | Yes | Remove the resource (repeating it leaves the resource absent, even if the 2nd response is `404`) |
| `POST` | No | No | Create or trigger non-idempotent work; retrying without an idempotency key duplicates side effects |
| `PATCH` | No | Not guaranteed | **Partial update**; setting `{status: "paid"}` is idempotent, but `{op: "increment", by: 1}` is not |

Status codes engineers commonly swap:

- **`401 Unauthorized` vs `403 Forbidden`:** `401` means *unauthenticated* (missing or invalid credentials); `403` means *authenticated, but not allowed*.
- **`400` vs `422` vs `409`:** `400` is malformed syntax; `422` is valid syntax failing domain validation; `409 Conflict` is valid input colliding with current state (duplicate email, stale optimistic-lock version).
- **`502` vs `503` vs `504`:** `502 Bad Gateway` means an upstream returned an invalid response; `503 Service Unavailable` means the server is overloaded or in maintenance; `504 Gateway Timeout` means the upstream did not answer in time.

### 3. TCP flow control vs congestion control

Saying "TCP is reliable because of the 3-way handshake" is not enough above junior level. Interviewers ask how TCP avoids flooding a slow receiver versus flooding the network in between.

| Mechanism | Protects | Signal used | How it throttles |
|---|---|---|---|
| **Flow control** | The **receiver's** memory buffer | Receiver's **advertised window** (`rwnd`) in every ACK header | Sender never keeps more unacknowledged bytes in flight than `rwnd` |
| **Congestion control** | **Routers and links** along the network path | Packet loss, duplicate ACKs, ECN marks, RTT growth | Sender maintains a **congestion window** (`cwnd`): **Slow Start** grows it exponentially, **Congestion Avoidance** grows linearly, loss cuts it |

The sender's effective ceiling is always `min(rwnd, cwnd)`. TCP also closes connections via a 4-way FIN/ACK handshake, leaving the active closer in **`TIME_WAIT`** (typically 2×MSL, ~60s on Linux) so delayed packets from the old connection cannot corrupt a new socket reusing the same IP/port tuple.

### 4. Processes, threads, coroutines and memory

"Threads share memory and processes don't" is the half-answer interviewers push past. They want to know *why* a process context switch is measurably slower on the CPU.

![Process context switch flushing virtual address space and TLB versus thread switch sharing the heap and page tables](diagrams/process-vs-thread-switch.drawio.svg)

**In short:** switching processes swaps page tables and flushes the CPU's address-translation cache (TLB), whereas switching threads in the same process keeps the address space hot.

1. **Process:** isolated virtual memory (code, heap, open file descriptors). Switching processes enters the kernel, swaps the page-table base register and invalidates TLB entries, causing a burst of memory cache misses.
2. **OS thread:** shares the process's heap and file descriptors, with its own stack and CPU registers. Switching still enters the kernel, but keeps the same page table and warm TLB.
3. **User-space coroutine / goroutine:** scheduled in user space onto a small pool of OS threads with a tiny growable stack (e.g. ~2 KB in Go). Switching avoids kernel traps, letting one server hold hundreds of thousands of concurrent I/O waits.

**Stack vs heap:** the **stack** is per-thread, LIFO, fast (pointer bump) and holds local frames; the **heap** is shared, dynamically allocated and reclaimed by garbage collection or explicit free. Long-lived heap allocations create GC pause pressure.

### 5. Hashing, encryption, encoding and signing

Under interview stress, engineers mix up these four primitives — especially around JWTs and passwords.

| Primitive | Reversible? | Needs a key? | Right job |
|---|---|---|---|
| **Encoding** (Base64, URL) | Yes, by anyone | No | Safe transport of bytes as text — provides **zero security** (a JWT payload is just Base64URL-encoded) |
| **Encryption** (AES-GCM, RSA) | Yes | Yes (symmetric or public/private) | Confidentiality: hiding data in transit (TLS) or at rest |
| **Fast hash / HMAC** (SHA-256, HMAC-SHA256) | No | Hash: no · HMAC: secret key | Integrity checks, content addressing, API request signing (never raw passwords) |
| **Password hash** (Argon2id, bcrypt, scrypt) | No | No (uses random per-user **salt**) | Storing passwords: intentionally slow and memory-hard to defeat GPU brute force |

## In practice

Fixing two classic SQL traps in PostgreSQL or MySQL:

```sql
-- Trap 1: returns 0 rows if any archived_orders.customer_id is NULL
SELECT id FROM customers
WHERE id NOT IN (SELECT customer_id FROM archived_orders);

-- Safe: NOT EXISTS handles NULLs cleanly and often uses an anti-join
SELECT c.id FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM archived_orders a WHERE a.customer_id = c.id
);

-- Trap 2: count total rows vs non-NULL emails in one scan
SELECT COUNT(*) AS total_users, COUNT(email) AS users_with_email
FROM customers;
```

## Pitfalls

- **Using `WHERE` vs `HAVING` backwards.** Filtering ungrouped rows in `HAVING` forces the database to group every row first; filter raw rows in `WHERE` and only aggregate conditions in `HAVING`.
- **Treating JWTs as encrypted.** Standard signed JWTs (JWS) are Base64URL-encoded JSON plus a signature; anyone who intercepts the token can read every claim inside it. Never put secrets or PII in a plain JWT.
- **Hashing passwords with SHA-256.** SHA-256 runs billions of hashes per second on a GPU; always use Argon2id (or bcrypt/scrypt) with a unique random salt per user.
- **Running blocking CPU work on an event loop.** Hashing passwords or compressing large payloads synchronously inside a Node.js event loop or reactive I/O thread stalls every other in-flight request.

## Self-check

1. Why does `SELECT price * qty AS total FROM order_items WHERE total > 100` fail, while `ORDER BY total` works?
2. A table has 10 rows: 3 have `deleted_at = NULL`, 2 have `'2026-01-01'`, and 5 have `'2026-02-01'`. How many rows does `WHERE deleted_at != '2026-01-01'` return?
3. Compare `PUT` and `PATCH` on semantics and retries, and explain `401` vs `403`.
4. How do TCP **flow control** and **congestion control** differ, and which side drives each?
5. Beyond "threads share memory," why is a process context switch slower on the CPU than a thread switch?
6. Spot every mistake in: *"We encrypt passwords with SHA-256 and decrypt them at login."*

<details>
<summary>Answers</summary>

1. SQL evaluates `FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`. `WHERE` runs before `SELECT` defines `total`, while `ORDER BY` runs after `SELECT`.
2. **5 rows**, not 8. `NULL != '2026-01-01'` evaluates to `UNKNOWN`, which `WHERE` drops. Include `NULL` with `IS NULL OR ...` (or `IS DISTINCT FROM` in PostgreSQL).
3. `PUT` replaces the full resource and is idempotent (safe to retry). `PATCH` applies a partial change and is only retry-safe when the operation itself is idempotent or guarded by a version/key. `401` means unauthenticated (bad/missing credentials); `403` means authenticated but unauthorized.
4. **Flow control** protects the receiver's buffer via the receiver's advertised window (`rwnd`). **Congestion control** protects the network via the sender's congestion window (`cwnd`, driven by packet loss/RTT). Effective in-flight cap is `min(rwnd, cwnd)`.
5. A process switch swaps virtual memory page tables and flushes the CPU's TLB, triggering memory-translation cache misses. Threads in the same process keep the same page table and warm TLB.
6. Three mistakes: passwords are **hashed** one-way (never encrypted/decrypted); **SHA-256** is too fast for GPUs (use Argon2id or bcrypt); and each password needs a unique random **salt**.

</details>

## Related

- [REST](../02-apis/rest.md): HTTP methods, idempotency, status codes and resource design.
- [Authentication basics: passwords, sessions and tokens](../03-authentication/authentication-basics.md): password storage, sessions, tokens and cookies.
- [HTTP](../../basics/01-internet/http.md): HTTP request/response structure and status codes.
- [How the internet works](../../basics/01-internet/how-the-internet-works.md): TCP, UDP, packets and handshakes.
- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): how PostgreSQL, MySQL and Oracle execute queries under the hood.

## References

- [RFC 9110: HTTP Semantics (IETF)](https://datatracker.ietf.org/doc/html/rfc9110): formal definitions of safe and idempotent HTTP methods (`GET`, `PUT`, `DELETE`, `POST`) and status codes.
- [HTTP response status codes (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status): authoritative reference for `401` vs `403`, `409`, `422`, and `502`/`503`/`504`.
- [RFC 9293: Transmission Control Protocol (IETF)](https://datatracker.ietf.org/doc/html/rfc9293): TCP state machine (`TIME_WAIT`), sliding window flow control and congestion control references.
- [Password Storage Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html): Argon2id, bcrypt, scrypt and salting guidelines.
