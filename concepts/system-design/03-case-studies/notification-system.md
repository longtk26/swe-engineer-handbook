---
title: Notification system
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 10
status: draft
last_reviewed:
---

# Notification system

> **TL;DR:** Other services call a notification service with "send template X to user Y". It checks the user's settings and limits, renders the message, saves it to a log, and puts it on a **separate queue per channel** (iOS push, Android push, SMS, email). Workers take messages off each queue and hand them to the outside provider for that channel (APNs, FCM, an SMS gateway, an email service), retrying failures with backoff. The decision that matters most is accepting **at-least-once delivery** and removing duplicates on our side, because the outside providers can fail at any step and exactly-once delivery across them isn't possible.

## Requirements

**Functional**

- "Which kinds of notification?" Push to iOS and Android apps, SMS, and email.
- "What triggers them?" Events in other services ("your order has shipped", a login code) and scheduled campaigns from the marketing team.
- "How fast must they arrive?" Within seconds normally. Login codes must never wait behind a campaign; marketing can be delayed under load.
- "Can users opt out?" Yes, per channel and per category (orders, security, marketing). Security messages can't be turned off.
- "Do we write the text?" Teams pick a template and pass the values; the service renders it in the user's language.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 40 million push, 20 million email and 2 million SMS a day; campaigns to 30 million users at once |
| Latency | Seconds for transactional messages; minutes are fine for campaigns |
| Reliability | A transactional notification is never lost; duplicates are rare |
| Availability | One provider failing (say, the SMS gateway) doesn't stop the other channels |

**Out of scope:** in-app message inboxes and the analytics dashboard (we only emit the events it needs).

## Estimation

| Assumption | Value |
|---|---|
| Notifications per day | 62 million (40 M push, 20 M email, 2 M SMS) |
| A campaign | 30 million push notifications, sent within 10 minutes |
| One log record | about 500 bytes |
| Log kept | 90 days |

- **Average rate:** 62 M ÷ 10⁵ ≈ **600 per second**.
- **Campaign burst:** 30 M ÷ 600 s = **50,000 per second**, almost a hundred times the average. The queues absorb the burst, and the campaign is spread out over time rather than sending everything at once.
- **Log:** 62 M × 500 bytes ≈ 31 GB a day; over 90 days about **2.8 TB**.
- **Cost:** SMS is billed per message, so a bug that sends each SMS twice doubles the bill. Deduplication and limits matter most on that channel.

## API and data model

```http
POST /v1/notifications
Idempotency-Key: order-81723-shipped
{"user_id": 4211, "template": "order_shipped", "params": {"order": "81723"},
 "channels": ["push", "email"], "priority": "transactional"}
→ 202 {"notification_id": "1867265305239379968"}

POST /v1/devices          {"user_id": 4211, "platform": "ios", "token": "…"}
PUT  /v1/users/4211/notification-settings   {"marketing": {"sms": false}}
```

| Table or key | Fields | Notes |
|---|---|---|
| `contacts` | user_id, email, phone, language, time zone | Read on every send: cached |
| `devices` | user_id, platform, push token, last_seen | A user can have several devices; stale tokens are removed |
| `settings` | user_id, category, channel, opted_in | Checked before anything is queued |
| `templates` | name, language, channel, title, body | Versioned so a change can be rolled back |
| `notification_log` | id, idempotency key, user_id, channel, status, timestamps | The record of what was sent; also used to remove duplicates |

## High-level design

![Services call the notification service, which checks settings and limits, logs the message and puts it on a queue per channel; workers send each one to APNs, FCM, the SMS provider or the email provider](diagrams/notification-system-architecture.drawio.svg)

Each channel has its own queue and its own workers, so a slow SMS provider never holds up push or email.

1. A service calls the notification API with a user, a template and its values.
2. The notification service checks the caller is allowed, then looks up the user's contacts, devices and settings (from the cache, falling back to the database). Channels the user opted out of are dropped.
3. It checks the user's limits (no more than a few marketing messages a day) and renders the template for each remaining channel.
4. It writes the message to the notification log with status `queued`, then puts it on that channel's queue. Transactional messages go to a high-priority queue.
5. Channel workers take messages off the queue and call the provider: APNs for iOS, FCM for Android, an SMS gateway, an email service.
6. The worker updates the log (`sent`, or `failed` with the reason). Delivery, open and click events from the providers flow back as events for analytics.

**Device tokens.** Push needs a token per app install. The app asks the operating system for one at startup and sends it to `POST /v1/devices`. When a provider answers that a token is no longer valid (the app was removed), the worker deletes it.

## Deep dives

### Never losing a notification

Each hop can fail: the service can crash after accepting a request, the queue can lose a message, a provider can time out.

![A worker takes a message, checks the log for an earlier send, calls the provider, and on success marks it sent; a temporary failure goes back to the queue with a delay, a message that keeps failing goes to the dead-letter queue, and an invalid device token is deleted](diagrams/notification-system-retries.drawio.svg)

A message leaves the queue only once its outcome is recorded, so a crash at any point means it's tried again, never dropped.

| Risk | Protection |
|---|---|
| The service crashes between accepting and queueing | Write the log row and the queue message together (the log is the source of truth, and a sweeper re-queues rows stuck in `queued`) |
| The queue loses messages | A durable queue that keeps messages on disk and replicates them |
| A worker crashes mid-send | The message is only removed from the queue after the provider call and the log update; otherwise another worker gets it again |
| The provider times out or is down | Retry with exponential backoff; after a set number of tries, move the message to a **dead-letter queue** and alert |

All of this gives **at-least-once** delivery: a message can be sent twice (a worker sent it, then crashed before marking it done), but it won't be lost.

### Duplicates

Exactly once isn't possible end to end: once the SMS gateway has accepted a message, we can't take it back, and a crash right after that call leaves us not knowing whether it went out. So we make duplicates rare instead:

| Where | How |
|---|---|
| The calling service retries | The `Idempotency-Key` header: a second request with the same key returns the first result and queues nothing |
| The queue redelivers | The worker checks the log before sending: if this notification is already `sent`, it skips it. Some queues also drop duplicates themselves for a few minutes (Amazon SQS FIFO queues do this for 5 minutes) |
| The provider | Some providers accept our ID and ignore a repeat; for those that don't, the check above is the last line of defence |

### Settings, limits and quiet hours

| Rule | Why |
|---|---|
| Opt-outs per category and channel | Users who can't turn off marketing turn off all notifications, or remove the app |
| A frequency cap per user, for example 3 marketing pushes a day | Too many notifications drive users away; it's a [rate limiter](../02-building-blocks/rate-limiter.md) keyed by user and category |
| Quiet hours in the user's time zone | A campaign at 3 a.m. local time is held until morning |
| A one-click unsubscribe link in every marketing email | Mail providers expect it, and it's cheaper than being marked as spam |

### Priorities and bursts

A campaign to 30 million users puts 30 million messages on the push queue. A login code arriving behind them would wait minutes.

**Choice:** separate queues for transactional and marketing messages, with dedicated workers for transactional ones; campaigns are released into the queue in batches by a scheduler, which also spreads them across time zones.

### Providers fail too

Outside providers have outages and quotas. For SMS and email, contract a second provider and switch the workers over when error rates rise. Push has no alternative (only APNs reaches iPhones), so those messages wait in the queue and retry.

## Bottlenecks and trade-offs

- **What breaks first:** campaign bursts against provider quotas. Spread campaigns out and keep transactional traffic on its own queue.
- **Template mistakes:** a broken template sends nonsense to millions. Preview templates, send to a test group first, and version them.
- **What to monitor:** queue depth and age per channel (the first sign of trouble), provider error rates, messages in the dead-letter queue, and delivery and open rates per template.
- **At ten times the scale:** more workers per channel (the queues make that a setting), sharding the log by user, and more provider capacity negotiated ahead of time.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | Channels, triggers, how fast, opt-outs, volume per channel and the campaign burst |
| 2. Propose a high-level design and get buy-in | 12 min | Notification service, settings check, queue per channel, workers, providers, device tokens |
| 3. Deep dive | 23 min | Offer reliability first (no loss, at-least-once), then duplicates, then settings and limits, then priorities |
| 4. Wrap up | 5 min | Provider failover, template safety, monitoring queue depth |

## Follow-up questions

1. How would you send a campaign at 9 a.m. local time to users in every time zone?
2. A user has the app on a phone and a tablet. Do both get the push?
3. How do you tell whether a notification was actually seen?
4. The email provider is down for an hour. What happens to the messages, and to login codes sent by email?

<details>
<summary>Answers</summary>

1. The scheduler groups users by time zone and releases each group into the queue when it's 9 a.m. there, so the campaign goes out in about 24 waves instead of one burst.
2. Usually yes: the service sends to every registered device token, because the user may be on either. Some products send to the most recently active device only, or clear the notification on the others once it's opened on one.
3. Delivery reports come back from the providers for SMS and email; for push, the app reports when a notification is opened. These events go to analytics, joined to the notification ID in the log.
4. The email workers' calls fail, so messages retry with backoff and stay in the queue; after the retries run out they go to the dead-letter queue to be replayed later. Login codes can't wait an hour, so the service should offer another channel (push or SMS) or let the user ask for a new code, and switch to the second email provider if one is set up.

</details>

## Self-check

1. Why does each channel get its own queue and workers instead of one queue for everything?
2. Walk through what happens when a worker crashes right after the SMS provider accepted a message. Is the message lost or duplicated, and why?
3. How does an idempotency key stop duplicates caused by a calling service retrying?
4. Why is the user's settings check done before queueing, and not by the workers?
5. A campaign is slowing down login codes. What change fixes it?

<details>
<summary>Answers</summary>

1. The channels have different providers, speeds, quotas and failures. Separate queues let each scale on its own, and keep a slow or broken provider from blocking the others.
2. It may be duplicated. The worker never marked the message done, so the queue gives it to another worker, which sends it again. The check against the log reduces this, but if the crash came before the log update, the second worker can't know it was sent. That's the price of not losing messages.
3. The service stores the key with the first request's result. A retry with the same key finds it and returns the same notification ID without queueing anything new.
4. Checking early avoids queueing, rendering and logging messages that will never be sent, which matters most for large campaigns. The workers then only deal with sending.
5. Give transactional messages their own queue and workers so they never wait behind marketing, and release campaigns into their queue in batches.

</details>

## Related

- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): the durable queues, acknowledgements and dead-letter queues this design relies on.
- [Rate limiter](../02-building-blocks/rate-limiter.md): frequency caps per user and per category.
- [Unique ID generator](../02-building-blocks/unique-id-generator.md): notification IDs created without a central counter.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): moving slow work onto a queue with workers.
- [News feed](news-feed.md): tells followers about new posts through this system.
- [Chat system](chat-system.md): pushes messages to users who are offline.
- [File storage and sync](file-storage-sync.md): telling a user's other devices that a file changed.
- [Video streaming platform](video-streaming.md): telling an uploader that their video is ready.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 10: Design a notification system.
- [Sending notification requests to APNs (Apple Developer docs)](https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns): how a server sends a push notification to an iOS device token.
- [Registering your app with APNs (Apple Developer docs)](https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns): how an app gets the device token the server stores.
- [Firebase Cloud Messaging (Firebase docs)](https://firebase.google.com/docs/cloud-messaging): sending push notifications to Android (and other) apps.
- [What is Amazon SES? (AWS docs)](https://docs.aws.amazon.com/ses/latest/dg/Welcome.html): an email sending service of the kind the email workers call.
- [Using dead-letter queues in Amazon SQS (AWS docs)](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html): setting aside messages that keep failing.
- [Exactly-once processing in Amazon SQS (AWS docs)](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html): the 5-minute deduplication interval of FIFO queues.
- [RFC 8058: Signaling One-Click Functionality for List Email Headers](https://www.rfc-editor.org/rfc/rfc8058): the one-click unsubscribe header for marketing email.
