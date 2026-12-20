---
title: Transactions and ACID
track: backend
section: 09-more-about-databases
group: More about Databases
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-07
---

# Transactions and ACID

> **TL;DR:** A transaction groups several reads and writes into one unit that either fully happens or doesn't happen at all. ACID names its four promises: atomic (all or nothing), consistent (declared rules such as constraints still hold), isolated (concurrent transactions don't see each other's half-done work, to a degree set by the isolation level) and durable (once committed, it survives a crash). A transaction alone doesn't give you exactly-once effects: you also need idempotency (a unique key that makes a repeat do nothing), short transactions, and retries for the errors the database raises on purpose.

## Why it matters

Money and scores are the places where "almost right" is wrong. A payout that debits a balance but crashes before recording the payout loses money. Two workers that pick up the same grading job score a submission twice. Two requests that each check "is there enough budget left?" both pass and overspend. A retry after a timeout pays someone a second time.

Transactions solve the first problem on their own. The others need the right isolation level, locks or constraints, and idempotency on top. Interviewers for backend roles ask about all of them, usually as a scenario: "a job is delivered twice, what happens?"

## How it works

### A transaction, step by step

1. `BEGIN` starts the transaction.
2. Statements run. Their changes are visible inside the transaction, but not to anyone else yet.
3. `COMMIT` makes every change visible at once and durable. `ROLLBACK` throws them all away.

Without `BEGIN`, every statement is its own transaction that commits right away: this is *autocommit*, the default in PostgreSQL and MySQL. Two separate `UPDATE`s in autocommit mode are two transactions, and a crash between them leaves half the work done.

In PostgreSQL, an error inside a transaction puts it in an *aborted* state: every further statement is rejected until you `ROLLBACK`. A *savepoint* marks a point you can roll back to without losing the whole transaction (`SAVEPOINT s1` … `ROLLBACK TO s1`); ORMs use savepoints for "nested transactions".

### The four ACID promises

| Letter | Promise | How the database keeps it | What it does not cover |
|---|---|---|---|
| **A**tomicity | All the transaction's changes happen, or none do | Changes are written to a log first; on rollback or crash recovery, unfinished work is undone | Anything outside this database: an HTTP call, an email, a message sent to a broker |
| **C**onsistency | The data moves from one valid state to another | It checks the rules you declared (`NOT NULL`, `CHECK`, `UNIQUE`, `FOREIGN KEY`) and rejects the transaction if one fails | Rules that live only in application code. This "C" is also not the "C" of the CAP theorem, which is about replicas agreeing |
| **I**solation | Concurrent transactions don't interfere with each other | MVCC snapshots and locks, at the strength of the isolation level | Full protection only at serializable; weaker levels allow some anomalies (below) |
| **D**urability | A committed transaction survives a crash or power loss | `COMMIT` returns only after the log record is flushed to disk (the write-ahead log, or WAL); data pages are written later and can be rebuilt from the log | Losing the disk itself: that needs replicas and backups. Settings such as PostgreSQL's asynchronous commit or MySQL's `innodb_flush_log_at_trx_commit` trade some durability for speed |

Consistency is the only letter that depends mostly on you. The database can only enforce what you declare, so a rule like "a submission has at most one score per grading run" should be a `UNIQUE` constraint, not just an `if` in code.

### What goes wrong when transactions run at the same time

Isolation is where most real bugs live. These are the *anomalies*, the wrong results concurrent transactions can produce:

| Anomaly | What happens | Example |
|---|---|---|
| Dirty read | You read another transaction's uncommitted change, which may be rolled back | A report shows a payout that never happened |
| Non-repeatable read | You read a row twice and get different values, because someone committed in between | A scoring job reads the rubric, it changes, and the job reads the new version halfway through |
| Phantom read | You run the same query twice and get a different set of rows | "Count submissions in this run" changes while you're grading |
| Lost update | Two transactions read a value, both compute a new one, and the second write overwrites the first | Two payouts read balance 100, each subtracts 30 and writes 70: one debit is lost |
| Write skew | Two transactions read the same condition, each writes something different that, together, breaks the condition | Weekly cap is 1,000, 900 is paid. Two payouts of 80 each read "900 paid", both pass the check, and 1,060 is paid |

Lost update and write skew aren't in the SQL standard's list. They come from later work on snapshot isolation (Berenson et al., in References), and they are the two that hurt most in payment and scoring code.

### Isolation levels

Each level blocks more anomalies and costs more: more waiting or more aborted transactions. This is what PostgreSQL does at each level:

| Level | Dirty read | Non-repeatable read | Phantom | Lost update | Write skew |
|---|---|---|---|---|---|
| Read committed (default) | Prevented | Possible | Possible | Possible for read-then-write in app code | Possible |
| Repeatable read (snapshot isolation) | Prevented | Prevented | Prevented | Prevented: the second writer fails with a serialization error | Possible |
| Serializable | Prevented | Prevented | Prevented | Prevented | Prevented: one transaction fails with a serialization error |

Two facts that matter for code:

- **Stronger levels work by aborting transactions.** At repeatable read and serializable, PostgreSQL raises `SQLSTATE 40001` (serialization failure) instead of producing a wrong result. Your code must catch it and rerun the *whole* transaction from `BEGIN`.
- **Defaults and meanings differ by engine.** PostgreSQL and Oracle default to read committed; MySQL defaults to repeatable read, but its plain `SELECT` reads an old snapshot while `UPDATE` changes the latest row, so it does not stop lost updates. [Relational databases compared](../01-relational-databases/relational-databases-compared.md) covers how each engine implements the levels.

### Tools for safe concurrent writes

You rarely make everything serializable. Instead, pick the smallest tool that protects the rule you care about:

| Tool | How | Use it when |
|---|---|---|
| Atomic conditional update | `UPDATE balances SET cents = cents - 30 WHERE id = 1 AND cents >= 30`, then check the number of rows affected | One row, a simple rule. Under read committed, a second concurrent `UPDATE` waits, then rechecks its `WHERE` against the new value |
| Pessimistic lock | `SELECT ... FOR UPDATE` locks the rows; others wanting to write or lock them wait until you commit | You must read, decide in code, then write. Also fixes write skew if every writer locks the same "parent" row (the project, the budget) |
| Optimistic lock | A `version` column: `UPDATE ... SET version = version + 1 WHERE id = ? AND version = ?`; zero rows affected means someone else won, so reload and retry or report a conflict | Conflicts are rare, and you don't want to hold locks while the user or a slow step thinks |
| Serializable + retry | Run at serializable and retry on `40001` | Rules that span many rows and are hard to protect with one lock |
| Unique constraint | `UNIQUE (run_id, submission_id)`; the second insert fails or is skipped with `ON CONFLICT` | "At most once" rules. The constraint holds even when every check in code was raced past |
| `FOR UPDATE SKIP LOCKED` | Each worker locks the next free rows and skips rows another worker holds | A job table read by many workers, so they don't wait on each other |

**Deadlocks.** Transaction 1 locks row A then wants B; transaction 2 locks B then wants A. Each waits for the other. The database detects this and aborts one of them (PostgreSQL error `40P01`, MySQL error 1213). Prevent it by locking rows in the same order everywhere, for example by sorted ID, and handle it by retrying, like a serialization failure.

### Exactly-once effects

Exactly-once *delivery* is impossible over a network: when a request times out, the sender can't know whether the work happened, so a safe system retries, and retries mean duplicates. What you can build is an exactly-once *effect*: deliver at least once, and make the handler *idempotent*, meaning that doing it twice leaves the same result as doing it once.

1. **Give each operation an idempotency key.** The client (see [REST](../02-apis/rest.md) for the HTTP header) or the producer of the job picks a unique ID (a UUID, or a natural key such as `run_id + submission_id`) and sends the same ID on every retry.
2. **Record the key in the same transaction as the effect,** under a unique constraint. The first attempt inserts the key and does the work; a repeat hits the constraint and does nothing. Because both writes are in one transaction, there is no state where the work happened but the key wasn't recorded, or the reverse.
3. **On a repeat, return the first result.** Store the response or the resulting row, and check that the repeat's parameters match the first request; a reused key with different parameters is a client bug and should be rejected.

**Side effects outside the database.** A payment provider, an email or a message broker can't join your transaction. Never call them while a transaction is open: the call can succeed and the transaction then roll back, and locks stay held for the whole network round trip. Split the work instead:

1. **Transaction 1:** record the intent, for example a `payouts` row with status `pending`, the idempotency key and the balance debit. Commit.
2. **Outside any transaction:** call the provider, passing the same idempotency key, if the provider supports one.
3. **Transaction 2:** record the result: status `paid` with the provider's reference, or `failed` with the debit reversed.
4. **A reconciler job** finds rows stuck in `pending` (the process crashed between steps) and retries step 2 with the same key. The provider's own idempotency stops a double payment.

**Events: the transactional outbox.** To publish an event when data changes, insert the event into an `outbox` table in the same transaction as the change. A separate relay reads the outbox and publishes to the broker. The event exists if and only if the change committed. The relay can still publish twice (it may crash after publishing but before marking the row sent), so consumers deduplicate by event ID, using the same idempotency-key pattern in their own transaction.

**Distributed transactions** (two-phase commit, `PREPARE TRANSACTION` in PostgreSQL, XA in MySQL) can commit across two databases, but a coordinator failure leaves participants holding locks until it recovers. Most backends avoid them and use the outbox, idempotent consumers and *compensating actions* (a refund that undoes a payout) instead. A chain of local transactions with compensations is called a *saga*.

### Keep transactions short

An open transaction holds row locks, so other writers wait. In PostgreSQL it also stops `VACUUM` from cleaning up old row versions, and in MySQL it stops undo purge. Do slow work (reading files, calling models or APIs) before `BEGIN` or after `COMMIT`. Set timeouts as a safety net; in PostgreSQL:

| Setting | Stops |
|---|---|
| `statement_timeout` | One statement running too long |
| `lock_timeout` | Waiting too long for a lock |
| `idle_in_transaction_session_timeout` | A session that opened a transaction and then went quiet |
| `transaction_timeout` (PostgreSQL 17+) | A whole transaction running too long |

Set them per role or per session, not globally, so a long migration or report can still get more time.

## In practice

**Scoring a submission exactly once.** A grading worker may receive the same job twice. The unique key makes the second attempt a no-op, and everything else in the transaction depends on whether the insert happened:

```sql
CREATE TABLE scores (
  run_id        bigint       NOT NULL,
  submission_id bigint       NOT NULL,
  score         numeric(5,2) NOT NULL CHECK (score BETWEEN 0 AND 100),
  PRIMARY KEY (run_id, submission_id)
);

BEGIN;
INSERT INTO scores (run_id, submission_id, score)
VALUES (42, 1001, 87.5)
ON CONFLICT (run_id, submission_id) DO NOTHING
RETURNING submission_id;
-- No row returned: already scored in this run. ROLLBACK and acknowledge the job.
-- One row returned: continue.
UPDATE grading_runs SET scored_count = scored_count + 1 WHERE id = 42;
INSERT INTO outbox (topic, payload) VALUES ('score.recorded', '{"run":42,"submission":1001}');
COMMIT;
```

If the worker crashes before `COMMIT`, nothing is saved and the redelivered job does the work. If it crashes after `COMMIT` but before acknowledging the job, the redelivery hits the conflict and skips the counter and the event, so `scored_count` stays right.

**Recording a payout.** The debit and the payout row commit together, and the idempotency key is the payout's primary key:

```sql
BEGIN;
UPDATE balances
SET available_cents = available_cents - 5000
WHERE contributor_id = 7 AND available_cents >= 5000;
-- 0 rows affected: not enough money. ROLLBACK.

INSERT INTO payouts (id, contributor_id, amount_cents, status)
VALUES ('0b6f…', 7, 5000, 'pending');
-- A retry with the same id fails here on the primary key, and the whole
-- transaction rolls back, debit included. Load and return the existing payout.
COMMIT;
-- Now, with no transaction open, call the provider with idempotency key '0b6f…'.
```

**Retrying on serialization failures and deadlocks (Go).** The transaction helper below commits when the callback returns `nil` and rolls back on an error. The retry has to wrap the *outermost* transaction: retrying a statement inside an aborted transaction only fails again.

```go
// runWithRetry reruns fn in a new transaction when the database aborted the
// previous attempt on purpose. fn must only touch the database: anything it
// sends elsewhere would be sent again on each retry.
func runWithRetry(ctx context.Context, tx *database.TransactionStruct,
	fn func(txCtx context.Context) error) error {
	const maxAttempts = 5
	for attempt := 1; ; attempt++ {
		err := tx.Execute(ctx, fn) // COMMIT can fail with 40001 too, so check its error
		var pgErr *pgconn.PgError
		retryable := errors.As(err, &pgErr) &&
			(pgErr.Code == "40001" || pgErr.Code == "40P01") // serialization failure, deadlock
		if !retryable || attempt == maxAttempts {
			return err
		}
		select { // back off a little longer each time, so the colliding transaction can finish
		case <-time.After(time.Duration(attempt*attempt) * 20 * time.Millisecond):
		case <-ctx.Done():
			return ctx.Err()
		}
	}
}
```

Every query inside `fn` must use `txCtx`, the context that carries the transaction. A query that uses the outer `ctx` or the plain connection pool runs in its own autocommit transaction: it can't see the uncommitted rows, isn't rolled back with the rest, and can even deadlock against the transaction waiting for it.

**When the `COMMIT` reply is lost.** If the connection drops during `COMMIT`, you can't tell whether it committed. Don't guess: retry the whole operation with the same idempotency key. If the first attempt committed, the unique key turns the retry into a no-op that returns the saved result.

## Pitfalls

- **Read, compute in code, write back.** `SELECT balance`, subtract in Go, `UPDATE ... SET balance = ?` loses updates at read committed. Do the arithmetic in the `UPDATE`, lock the row with `FOR UPDATE`, or use a version column.
- **Check-then-insert without a constraint.** "If no score exists, insert one" races: two workers both see none. Only a `UNIQUE` constraint makes it safe.
- **Calling external services inside a transaction.** The call can't be rolled back, and the transaction holds its locks while waiting on the network. Record intent, commit, call, then record the result.
- **Retrying the wrong thing.** Retrying one statement, or retrying inside a helper that joined an outer transaction, fails again because the transaction is already aborted. Retry the whole transaction, from the outermost level.
- **Choosing serializable or repeatable read without retry code.** These levels raise `40001` under normal load, not only in rare cases. Without a retry loop, users see random errors.
- **Locking rows in different orders.** Two code paths that update the same tables in different orders deadlock under load. Lock in a fixed order.
- **Long or idle transactions.** A transaction left open by a slow step or a forgotten rollback blocks writers and stops cleanup. Keep the slow work outside, and set `idle_in_transaction_session_timeout`.

## Self-check

1. In one sentence each, what do the four ACID letters promise? Which one depends most on the application?
2. Two requests each read a contributor's balance of 100, subtract 30 in application code and write 70, under read committed. What went wrong, and what are three ways to fix it?
3. A weekly payout cap is checked with `SELECT sum(amount)` before inserting a payout. Under load the cap is exceeded, even at repeatable read in PostgreSQL. Why, and how do you fix it?
4. A message queue delivers the same grading job twice. How do you make sure the score is stored once and the run's counter goes up once?
5. Why shouldn't you call a payment provider inside the database transaction that debits the balance? How do you pay out exactly once instead?
6. Your service sends `COMMIT` and the connection drops before the reply arrives. Did the transaction commit? What should the code do?
7. Two transfer transactions deadlock. Why does it happen, how do you prevent it, and how should the code react when it happens anyway?
8. When would you choose optimistic locking over `SELECT ... FOR UPDATE`?
9. Twenty workers pull jobs from one `jobs` table. How do you stop them from waiting on each other or taking the same job?
10. What exactly is on disk when `COMMIT` returns, and what can still lose committed data?

<details>
<summary>Answers</summary>

1. Atomicity: all of the transaction's changes happen or none do. Consistency: declared rules (constraints) hold after every transaction. Isolation: concurrent transactions don't see each other's half-done work, to the degree the isolation level sets. Durability: once committed, the changes survive a crash. Consistency depends most on the application, because the database can only enforce rules that are declared as constraints.
2. A lost update: both read 100 before either wrote, so the second write overwrote the first and one debit vanished. Fixes: do it in one statement (`SET balance = balance - 30 WHERE balance >= 30`); lock the row first with `SELECT ... FOR UPDATE`; or use a version column and retry when zero rows are updated. In PostgreSQL, repeatable read also catches it, by failing the second transaction with a serialization error.
3. Write skew: each transaction reads the same total from its own snapshot, sees room under the cap, and inserts a different row, so no row is written by both and snapshot isolation sees no conflict. Fix it by running at serializable with retries, or by making every payout lock a shared row first (the project's or contributor's budget row, `FOR UPDATE`) so the checks happen one at a time.
4. Make the work idempotent: a unique key on `(run_id, submission_id)`, `INSERT ... ON CONFLICT DO NOTHING RETURNING`, and update the counter only if a row was inserted, all in one transaction. The redelivered job finds the row already there and changes nothing.
5. The provider's call can't be rolled back: if the transaction later fails, the money is gone but the database says it wasn't paid. And the transaction holds locks for the whole call. Instead: commit a `pending` payout with an idempotency key and the debit; call the provider with that key; record the result in a second transaction; and let a reconciler retry stuck `pending` rows with the same key.
6. You can't know: it may have committed before the connection dropped. Retry the whole operation with the same idempotency key; if it did commit, the unique key makes the retry a no-op that returns the saved result.
7. Each transaction holds a lock the other one needs, for example they lock accounts A and B in opposite orders. Prevent it by always locking in the same order (such as by ascending ID). When it happens anyway, the database aborts one transaction (`40P01` in PostgreSQL), and the code retries it from the start.
8. When conflicts are rare, or the time between reading and writing is long (a user editing a form, a slow computation). Optimistic locking holds no locks while waiting and only pays the cost of a retry when a conflict really happens. With frequent conflicts on a hot row, `FOR UPDATE` wastes less work.
9. Each worker claims jobs with `SELECT ... FOR UPDATE SKIP LOCKED LIMIT n`: rows locked by another worker are skipped instead of waited on. For long jobs, mark the job `running` with a lease time and commit right away, rather than holding the lock for the whole job.
10. The transaction's log records (the WAL in PostgreSQL, the redo log in InnoDB) have been flushed to disk; the table pages are written later and can be rebuilt from the log. Committed data can still be lost if the disk itself fails without a replica or backup, or if durability was relaxed (PostgreSQL's asynchronous commit, `innodb_flush_log_at_trx_commit` other than 1, or a disk that lies about flushing its cache).

</details>

## Related

- [Relational databases compared](../01-relational-databases/relational-databases-compared.md): how PostgreSQL, MySQL and Oracle implement MVCC, isolation levels and locks.
- [REST](../02-apis/rest.md): idempotency keys at the HTTP level, so a client can retry a `POST` safely.
- [CI/CD basics](../../devops/11-ci-cd-tools/ci-cd-basics.md): zero-downtime expand-and-contract migrations, `lock_timeout` and avoiding DDL locks that block live transactions.
- [Message brokers: queues and event streams](../12-message-brokers/message-brokers-queues-and-event-streams.md): at-least-once delivery, idempotent consumers and the outbox relay.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): why local ACID transactions don't cross service databases, and how sagas and compensating actions replace them.
- [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md): what transactions look like in MongoDB, DynamoDB and Cassandra, and when that matters.
- [Database design patterns: SQL and NoSQL](../17-nosql-databases/database-design-patterns.md): keeping data that changes together in one item when transactions are limited.
- [Data replication](../16-scaling-databases/data-replication.md): extending durability past one disk with replicas, and how sync vs async replication trades write latency for data safety.
- ORMs (this section, not written yet): how ORMs open transactions for you and map nested transactions to savepoints.
- Database failure modes (this section, not written yet): what happens to transactions when a database or replica fails.
- The CAP theorem (section 16, not written yet): a different meaning of "consistency".
- [File storage and sync](../../system-design/03-case-studies/file-storage-sync.md): writing a file version and its change-log entry in one transaction.
- [Concurrency, transactions and data consistency](../19-interview-questions/concurrency-and-data-consistency.md): senior interview scenarios on lost updates, write skew, `SKIP LOCKED` and outboxes.

## References

- PostgreSQL: [Transactions (tutorial)](https://www.postgresql.org/docs/current/tutorial-transactions.html), [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [Explicit locking (row locks, deadlocks, advisory locks)](https://www.postgresql.org/docs/current/explicit-locking.html), [SELECT: the locking clause and `SKIP LOCKED`](https://www.postgresql.org/docs/current/sql-select.html), [INSERT … ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html), [Write-ahead logging](https://www.postgresql.org/docs/current/wal-intro.html), [Client connection defaults (timeouts)](https://www.postgresql.org/docs/current/runtime-config-client.html).
- MySQL 8.4: [InnoDB and the ACID model](https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html), [How to minimize and handle deadlocks](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks-handling.html).
- [Executing transactions (Go documentation)](https://go.dev/doc/database/execute-transactions): `BeginTx`, `Commit`, `Rollback`, and why every statement must go through the transaction.
- [Transactions (GORM)](https://gorm.io/docs/transactions.html): transactions in callbacks, nested transactions and savepoints.
- [Idempotent requests (Stripe API)](https://docs.stripe.com/api/idempotent_requests): how a payments API uses idempotency keys, saved results and parameter checks.
- [Pattern: Transactional outbox (microservices.io)](https://microservices.io/patterns/data/transactional-outbox.html): publishing events atomically with a database change.
- [A Critique of ANSI SQL Isolation Levels (Berenson et al., 1995)](https://www.microsoft.com/en-us/research/publication/a-critique-of-ansi-sql-isolation-levels/): the paper that defined snapshot isolation and the anomalies the standard's three phenomena miss.
