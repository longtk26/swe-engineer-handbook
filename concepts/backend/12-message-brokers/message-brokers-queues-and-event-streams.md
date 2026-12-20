---
title: "Message brokers: queues and event streams"
track: backend
section: 12-message-brokers
group: Message Brokers
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-07
---

# Message brokers: queues and event streams

> **TL;DR:** A message broker sits between services: a producer hands it a message and moves on, and consumers pick the message up when they're ready. A *queue* gives each message to one worker and deletes it once that worker confirms it; an *event stream* (a log) keeps every message in order inside partitions, and each group of consumers reads at its own position and can replay. Most brokers deliver *at least once*, and order holds only within a partition or key, so consumers must be idempotent: handling the same message twice must leave the same result as handling it once.

## Why it matters

When service A calls service B directly, A waits for B, fails when B is down, and slows down when B is slow. A broker breaks that link. The producer only needs the broker to be up; the consumer can be down, busy or scaled out, and the messages wait. This gives you:

- **Decoupling:** the producer doesn't know who consumes, or how many consumers there are.
- **Load levelling:** a burst of 100,000 jobs waits in the broker instead of crushing the workers.
- **Fan-out:** one event ("task completed") can feed billing, analytics and notifications without the producer calling each one.
- **Long work off the request path:** the API answers "accepted" at once, and workers do the slow part (exports, model inference, file processing).

The price: the system becomes *eventually consistent* (other services see the change a little later), messages can arrive twice or out of order, and a bug is harder to trace across services. Most interview questions on this topic are about handling exactly those costs.

## How it works

### The parts

| Term | Meaning |
|---|---|
| Producer (publisher) | The code that sends a message |
| Consumer (subscriber) | The code that receives and processes it |
| Broker | The server that stores messages and delivers them (Kafka, RabbitMQ, Google Cloud Pub/Sub, Amazon SQS) |
| Queue / topic | A named channel. A *queue* holds work for consumers; a *topic* is a feed that any number of subscribers can follow |
| Partition | A slice of a Kafka topic. Each partition is an ordered, append-only log; a topic is split into partitions so several consumers can read in parallel |
| Offset | A message's position in a partition (0, 1, 2…). A Kafka consumer's progress is one number per partition: the next offset to read |
| Consumer group | A set of consumers that share the work of one subscription. Each message goes to one member of the group |
| Ack (acknowledgement) | The consumer telling the broker "done, don't send this again". In Kafka the equivalent is *committing the offset* |
| Ack deadline / visibility timeout | How long the broker waits for an ack before it assumes the consumer died and delivers the message again |
| Dead-letter queue (DLQ) | Where a message goes after too many failed attempts, so it stops blocking or looping |

### Queues and event streams

The two shapes look alike from the producer's side. They differ in what happens after a message is read.

| | Queue (RabbitMQ, SQS) | Event stream (Kafka) |
|---|---|---|
| After a consumer acks | The message is deleted | The message stays until the retention time or size limit |
| Who gets a message | One consumer out of many (*competing consumers*) | Every consumer group gets every message; inside a group, each partition is read by one consumer |
| Replay old messages | No | Yes: move the offset back and read again |
| Progress tracking | The broker tracks each message (unacked, acked) | The consumer tracks one offset per partition |
| Ordering | Roughly FIFO, but lost as soon as several workers run in parallel or a message is retried | Strict within a partition, none across partitions |
| Scaling consumers | Add workers freely | At most one active consumer per partition per group, so the partition count is the limit |
| Good for | Jobs and tasks: "resize this image", "send this email" | Facts that many systems care about, history, rebuilding state: "order placed", audit logs, change data capture |

Google Cloud Pub/Sub sits in between. A *topic* fans out to any number of *subscriptions*, and each subscription gets its own copy of every message, like Kafka consumer groups. Inside one subscription, messages are acked one by one and shared among the subscribers, like a queue.

Two patterns sit on top of these shapes:

- **Point-to-point (work queue):** a *command* ("generate the export for project 42") goes to exactly one worker.
- **Publish/subscribe:** an *event* ("project 42 was exported") is a fact about the past; the publisher doesn't know who listens, and each subscriber reacts in its own way.

### Delivery guarantees

A message can be lost or doubled at two points: when the producer sends it, and when the consumer processes it.

**Consumer side.** What decides the guarantee is *when you ack (or commit the offset) compared with when you do the work*:

| Guarantee | Consumer does | If it crashes in the middle | Result |
|---|---|---|---|
| At most once | Ack first, then process | The message was already acked, so it's never redelivered | Lost messages, no duplicates |
| At least once | Process first, then ack | The ack never arrived, so the broker redelivers | No loss, some duplicates |
| Exactly once | Process and ack as one atomic step | Either both happened or neither did | No loss, no duplicates, but only inside a system that can do both in one transaction |

**Producer side.** The producer sends, the broker stores the message, but the reply gets lost. The producer retries, and now the broker has two copies. Brokers offer tools for this:

- **Kafka idempotent producer** (`enable.idempotence=true`): the broker gives each producer an ID and checks sequence numbers, so a retried send doesn't add a second copy to the partition.
- **RabbitMQ publisher confirms:** the broker confirms each message once it's safely stored; the producer resends anything unconfirmed. That avoids loss, but a lost confirm still causes a duplicate.

**What "exactly once" really means.** Brokers advertise it, but each version has limits:

- **Kafka transactions** make "read from topic A, write to topic B, commit the offset" atomic. Consumers that set `isolation.level=read_committed` only see messages from committed transactions. This is exactly-once *within Kafka*. Once your consumer writes to a database or calls an API, Kafka can't roll that back.
- **Pub/Sub exactly-once delivery** (an option on a subscription) promises no redelivery after a successful ack. It works only with pull subscriptions, only when subscribers connect in the same region, and publisher retries can still create duplicate messages.

So in practice you design for **at-least-once delivery plus idempotent processing**. The result is often called *effectively once*: a message may arrive twice, but its effect happens once.

### Idempotent consumers

A consumer is idempotent when processing the same message again changes nothing. Ways to get there, from simplest:

1. **Make the operation naturally idempotent.** "Set status to `done`" or an upsert can run twice safely; "add 1 to the counter" can't. Prefer writes that set a state over writes that change it by a delta.
2. **Record processed message IDs.** Give every message a unique ID (set by the producer, not the broker, so a retried publish keeps the same ID). In the same database transaction as the work, insert the ID into a table with a unique constraint. If the insert hits a conflict, it's a duplicate: ack it and skip the work.
3. **Check versions.** Each event carries a version or sequence number per entity; the consumer ignores events older than the version it already stored. This also handles events that arrive out of order.
4. **Pass an idempotency key downstream.** When the side effect is outside your database (a payment, an email), send the message ID as an idempotency key to the other service so it can drop the repeat.

### Ordering

- **Queues with several workers don't keep order.** Worker 1 can take message 1 and be slower than worker 2 with message 2. A retried message goes to the back.
- **Kafka keeps order per partition.** The producer picks the partition from the message *key* (by hashing it), so all messages with the same key (say, the same `project_id`) land in one partition and are read in order. Different keys run in parallel.
- **Pub/Sub keeps order per ordering key**, when ordering is turned on for the subscription and the producer publishes those messages from one region. A redelivered message makes all later messages for that key come again, and order may not hold for messages moved to a dead-letter topic.

The rule to say in an interview: *you get ordering per key, not globally, and you pay for it in parallelism*. A global order would mean one partition and one consumer. A very busy key (a *hot key*) becomes a bottleneck, because its messages can't be spread out.

### Failures and retries

1. A handler fails on a message. If the error is temporary (database timeout), don't ack: the broker redelivers, ideally after a growing delay (*exponential backoff*).
2. If the message can never succeed (bad JSON, a reference to a deleted row), retrying forever is a *poison message*. After N attempts, send it to a dead-letter queue, alert on it, and fix it by hand or replay it later. Pub/Sub, for example, lets you set a dead-letter topic on a subscription with 5 to 100 delivery attempts.
3. If processing takes longer than the ack deadline, the broker assumes the consumer died and gives the message to someone else, so it's processed twice. Extend the deadline while working, or split the work.

In Kafka a stuck message is worse: the offset is one number per partition, so a consumer can't skip message 7 and ack message 8. One poison message stops the whole partition until you move it aside (to a retry or dead-letter topic) and commit past it.

### Writing to the database and publishing an event

A service often has to save a row *and* publish an event. Doing both directly is a *dual write*, and it breaks: commit the row and crash before publishing, and the event is lost; publish first and the transaction rolls back, and you announced something that didn't happen.

The **transactional outbox** pattern fixes it. In the same database transaction as the business change, insert the event into an `outbox` table. A separate relay process reads the outbox and publishes to the broker, then marks the rows as sent. The relay can crash after publishing but before marking, so it may publish twice: consumers still need to be idempotent.

## In practice

An idempotent consumer in Go with `database/sql` and PostgreSQL. The broker client is left out; it calls the handler for each delivery, acks when the handler returns `nil`, and lets the message be redelivered otherwise.

```go
type TaskCompleted struct {
	EventID   string `json:"event_id"` // set by the producer, stable across retries
	ProjectID int64  `json:"project_id"`
}

var ErrPoison = errors.New("message can never be processed")

func (h *Handler) HandleTaskCompleted(ctx context.Context, data []byte) error {
	var evt TaskCompleted
	if err := json.Unmarshal(data, &evt); err != nil {
		return fmt.Errorf("%w: %v", ErrPoison, err) // caller sends it to the dead-letter queue
	}

	tx, err := h.db.BeginTx(ctx, nil)
	if err != nil {
		return err // temporary: let the broker redeliver
	}
	defer tx.Rollback()

	// The dedupe record and the real work commit together, or not at all.
	res, err := tx.ExecContext(ctx,
		`INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING`,
		evt.EventID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil // already processed: ack without doing the work again
	}

	if _, err := tx.ExecContext(ctx,
		`UPDATE projects SET completed_tasks = completed_tasks + 1 WHERE id = $1`,
		evt.ProjectID); err != nil {
		return err
	}
	return tx.Commit() // ack only after this succeeds
}
```

The counter update alone isn't idempotent; the `processed_events` insert in the same transaction makes the whole handler idempotent.

**Settings that decide the guarantees:**

| Broker | Setting | Why |
|---|---|---|
| Kafka producer | `acks=all`, `enable.idempotence=true` | The write counts only when all in-sync replicas have it, and retries don't create duplicates |
| Kafka consumer | `enable.auto.commit=false`, commit after processing | Auto-commit can commit offsets for messages you haven't finished, which turns a crash into lost messages |
| Kafka consumer | `max.poll.interval.ms` | If processing a batch takes longer, the consumer is dropped from the group, its partitions move to another consumer, and the batch is processed again |
| Kafka topic | Message key, partition count | The key decides ordering; the partition count caps how many consumers in a group can work at once |
| Pub/Sub subscription | Ack deadline, ordering, dead-letter topic, exactly-once | Ordering can't be changed after the subscription is created; exactly-once works only with pull subscriptions |
| RabbitMQ | Publisher confirms, manual consumer acks, prefetch | Acking only after processing gives at least once; prefetch limits how many unacked messages one consumer holds |

**What to watch in production:**

- **Consumer lag** (Kafka: how far the committed offset is behind the newest message) or **oldest unacked message age** (Pub/Sub, queues). Growing lag means consumers can't keep up: add consumers (up to the partition count), make processing faster, or find a stuck message.
- **Dead-letter queue size.** It should be near zero; anything there needs a look.
- **Redelivery rate.** A rising rate often means handlers are too slow for the ack deadline.

**Large payloads.** Brokers are built for small messages (Kafka's default maximum is about 1 MB). For big data, such as files, images or embeddings, store the data in object storage and send a message with a reference to it.

## Pitfalls

- **Trusting "exactly once".** It's limited to one broker, one region or one transaction scope. Any side effect outside it (database, email, external API) still needs an idempotent consumer.
- **Acking before the work is done.** Auto-commit, or acking as soon as a message arrives, silently turns at-least-once into at-most-once.
- **Non-idempotent side effects.** Counters, emails and payments repeated on redelivery. Dedupe by message ID or pass an idempotency key.
- **Using broker-assigned IDs for dedupe.** A producer retry can create a new message with a new broker ID. Put a stable event ID in the message body.
- **Assuming global order.** Order holds only per partition or key, and only with one consumer per key. Retries and dead-letter queues can reorder even that. Use version numbers when order matters.
- **Dual writes.** Saving to the database and then publishing (or the other way round) loses or invents events on a crash. Use an outbox.
- **No dead-letter queue.** One poison message retried forever blocks a Kafka partition or burns workers.
- **Too few partitions.** Extra consumers beyond the partition count sit idle. Adding partitions later changes which partition each key maps to, which breaks per-key ordering for a while.

## Self-check

1. You need to (a) resize every uploaded image once, and (b) let billing, analytics and search all react to "project created", including a new service that will want last month's events. Queue or event stream for each, and why?
2. A Kafka consumer commits its offset and then processes the batch. It crashes halfway. What happens to the rest of the batch? What if it processes first and commits after?
3. A teammate says: "Our broker has exactly-once delivery, so the consumer doesn't need to handle duplicates. It charges the customer's card." What's wrong?
4. All events for a project must be processed in order, but you need high throughput across projects. How do you set this up in Kafka? In Pub/Sub?
5. A topic has 6 partitions and you run 10 consumers in one group. What happens? How do you get more parallelism?
6. A service inserts an order and then publishes `OrderPlaced`. Now and then an order has no event. Why, and how do you fix it?
7. One message has malformed JSON. What happens to it, and to the messages behind it, in a queue and in Kafka? What should the consumer do?
8. Make this handler idempotent: on `TaskCompleted`, add 1 to the project's completed counter.
9. Consumer lag on a topic keeps growing. What do you check?

<details>
<summary>Answers</summary>

1. (a) A queue: it's a job, each image should be handled by one worker, and the message can go once done. (b) An event stream (or pub/sub topic): several independent consumers each need every event, and a log kept for a retention period lets the new service read from an old offset.
2. Commit first: the offsets are already saved, so after the restart the consumer starts after the batch and the unprocessed messages are lost (at most once). Process first: the crash happens before the commit, so the consumer restarts from the old offset and reprocesses some messages (at least once, with duplicates).
3. The exactly-once promise covers the broker's delivery or its own transactions, not the card charge. The consumer can crash after charging and before acking, or a producer retry can create a second message. Charge with an idempotency key (the event ID) and record processed IDs.
4. Kafka: use the project ID as the message key, so all of a project's events go to one partition and are read in order; spread projects over enough partitions for the parallelism you need. Pub/Sub: turn on message ordering on the subscription, publish with the project ID as the ordering key, and publish from one region. In both, a hot project is limited to one consumer's speed.
5. Six consumers each get one partition; the other four sit idle as standby. To scale, add partitions (keeping in mind that this changes the key-to-partition mapping) or make each consumer faster, for example by processing different keys concurrently inside it while keeping each key in order.
6. A dual write: the service committed the order and crashed (or the publish failed) before the event was sent. Use a transactional outbox: write the event to an outbox table in the same transaction, and let a relay publish it. Consumers must be idempotent because the relay can publish twice.
7. It fails every time it's retried. In a queue, it loops and wastes workers while other messages keep flowing. In Kafka, the consumer can't commit past it, so the whole partition stops. The consumer should recognise errors that can never succeed and send the message to a dead-letter queue (or topic) right away or after N attempts, then move on; alert on the dead-letter queue.
8. In one database transaction: insert the event ID into a `processed_events` table with a unique constraint; if the row already exists, skip the update and ack; otherwise increment the counter and commit, then ack. Better still, recompute the count from task rows (set a value rather than add to it).
9. Whether consumers are healthy and how many are active compared with the partition count; whether one partition is stuck (poison message, hot key) or all are slow; per-message processing time and slow downstream calls (database, APIs); whether consumers are being rebalanced repeatedly because processing exceeds the poll interval or ack deadline; and whether the producer rate jumped.

</details>

## Related

- Kafka and RabbitMQ compared (this section, not written yet): how the two main brokers differ inside.
- [Transactions and ACID](../09-more-about-databases/transactions-and-acid.md): the atomic commit that the outbox and dedupe table rely on.
- [Database design patterns: SQL and NoSQL](../17-nosql-databases/database-design-patterns.md): the outbox, CQRS read models and event sourcing as data designs.
- [SQL vs NoSQL: when to use which](../17-nosql-databases/sql-vs-nosql.md): systems with several stores that events keep in sync.
- [Caching basics](../04-caching/caching-basics.md): event-driven cache invalidation and avoiding dual-write races between a database and a cache.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): propagating trace context in message headers and monitoring consumer lag and dead-letter queues.
- [Throttling and rate limiting](../18-building-for-scale/throttling-and-rate-limiting.md): capping API and producer request rates alongside queue-based load levelling.
- [Circuit breakers](../18-building-for-scale/circuit-breakers.md): failing fast on synchronous downstream outages, and deferring non-blocking side effects to queues or an outbox when a circuit opens.
- [Monoliths, SOA and microservices](../13-architectural-patterns/monoliths-soa-and-microservices.md): where services talk through events instead of direct calls, and why sagas rely on outboxes and idempotent consumers.
- Backpressure and load shifting (section 18, not written yet): what to do when consumers fall behind.
- [Scaling from one server to millions of users](../../system-design/01-foundations/scaling-from-one-server-to-millions-of-users.md): moving slow work off the request path onto a queue and workers.
- [Notification system](../../system-design/03-case-studies/notification-system.md): a queue per channel, at-least-once delivery and dead-letter queues in a full design.
- [News feed](../../system-design/03-case-studies/news-feed.md): a fanout queue between posting and followers' feeds.
- [Chat system](../../system-design/03-case-studies/chat-system.md): queues between chat servers and the push notification service.
- [Search autocomplete](../../system-design/03-case-studies/search-autocomplete.md): carrying search logs to a streaming job for trending queries.
- [Web crawler](../../system-design/03-case-studies/web-crawler.md): queues between the crawler's stages.
- [Video streaming platform](../../system-design/03-case-studies/video-streaming.md): queues between the steps of a transcoding pipeline.
- [Concurrency, transactions and data consistency](../19-interview-questions/concurrency-and-data-consistency.md): senior interview scenarios on transactional outboxes, sagas and idempotent consumers.
- [Networking, OS and production reliability](../19-interview-questions/networking-os-and-production-reliability.md): senior interview questions on Kafka consumer OOMs, backpressure and DLQs.

## References

- [Apache Kafka design](https://kafka.apache.org/44/design/design/): partitions, consumer position, message delivery semantics, the idempotent producer and transactions.
- [Kafka message delivery guarantees (Confluent docs)](https://docs.confluent.io/kafka/design/delivery-semantics.html): how commit timing gives at-most-once or at-least-once, and `read_committed`.
- [Pub/Sub overview of core concepts (Google Cloud)](https://docs.cloud.google.com/pubsub/docs/pubsub-basics): topics, subscriptions, fan-out and the ack deadline.
- [Order messages (Google Cloud Pub/Sub)](https://docs.cloud.google.com/pubsub/docs/ordering): ordering keys, their limits and how redelivery affects order.
- [Exactly-once delivery (Google Cloud Pub/Sub)](https://docs.cloud.google.com/pubsub/docs/exactly-once-delivery): what the option guarantees and where it stops.
- [Dead-letter topics (Google Cloud Pub/Sub)](https://docs.cloud.google.com/pubsub/docs/handling-failures): forwarding messages after too many delivery attempts.
- [Reliability guide (RabbitMQ docs)](https://www.rabbitmq.com/docs/reliability): publisher confirms, consumer acks, redelivery and why consumers should be idempotent.
- [Pattern: Transactional outbox (microservices.io)](https://microservices.io/patterns/data/transactional-outbox.html): the dual-write problem and the outbox with a message relay.
