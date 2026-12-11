---
title: Chat system
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 12
status: draft
last_reviewed:
---

# Chat system

> **TL;DR:** Clients keep a **WebSocket** connection open to a stateful **chat server**, so messages travel both ways the moment they're sent. A sent message gets a sortable ID, is written to a **message store** partitioned by conversation, and is pushed to the recipient's chat server if they're online, or turned into a **push notification** if they aren't. Each device remembers the last message ID it has seen and fetches anything newer when it reconnects. The decision that matters most is how a message finds the server its recipient is connected to: a registry of which user is on which server, kept up to date as connections come and go.

## Requirements

**Functional**

- "One-to-one, groups, or both?" Both. Groups have at most 200 members.
- "Mobile, web, or both?" Both, and one person can be logged in on several devices at once; every device must show the same conversation.
- "Text only?" Text up to 4 KB per message for now. Photos and files are out of scope, but the design should leave room for them.
- "Do users see who is online?" Yes: online, or "last seen" time.
- "What happens when the recipient is offline?" They get a push notification, and the message is waiting when they open the app.
- "How long is history kept?" Forever.
- "End-to-end encryption?" Not in the first version.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 30 million daily active users, 40 messages per user per day |
| Latency | A message reaches an online recipient in under 500 ms |
| Ordering | Messages in one conversation appear in the same order on every device |
| Durability | A message the server has acknowledged is never lost |
| Availability | Losing one chat server only disconnects its users for a few seconds |

**Out of scope:** media files, voice and video calls, end-to-end encryption, search over history.

## Estimation

| Assumption | Value |
|---|---|
| Daily active users | 30 million |
| Messages sent per user per day | 40 |
| Stored size of one message with its metadata | 200 bytes |
| Users online at the busiest moment | 30% of daily users |
| Open connections one chat server holds (rule of thumb, check in a load test) | 50,000 |

- **Writes:** 30 M × 40 = 1.2 B messages a day → 1.2 B ÷ 10⁵ = **12,000 messages per second**, about 30,000 at peak.
- **Reads:** each message is read about once per recipient device, so reads and writes are roughly 1 : 1 for one-to-one chats; a group message is read by many.
- **Storage:** 1.2 B × 200 bytes = 240 GB a day → about **90 TB a year**, before replicas. History is kept forever, so this keeps growing.
- **Connections:** 30% of 30 M = 9 M open WebSockets at peak → 9 M ÷ 50,000 = **180 chat servers**, plus spare servers to absorb a failed one's users.

## API and data model

Most actions go over plain HTTP to stateless API servers; messages go over the WebSocket.

```http
POST /v1/login                         → token + the address of a chat server to connect to
GET  /v1/conversations/{id}/messages?after=1867265305239379968&limit=50
POST /v1/groups                        → create a group
```

Over the WebSocket (JSON frames):

```json
→ {"type": "send", "client_msg_id": "a1f3…", "conversation_id": 9001, "text": "On my way"}
← {"type": "ack", "client_msg_id": "a1f3…", "message_id": 1867265305239379968}
← {"type": "message", "conversation_id": 9001, "message_id": 1867265305239380123, "from": 42, "text": "Great"}
```

| Table or key | Fields | Notes |
|---|---|---|
| `messages` | conversation_id, message_id, sender_id, text, created_at | Partition by conversation_id, sorted by message_id: "the latest 50 messages of this chat" is one read from one partition |
| `conversation_members` | conversation_id, user_id, joined_at | Who receives a group message |
| `device_cursors` | user_id, device_id, conversation_id, last_seen_message_id | What each device has already received |
| `presence` | user_id → online, or last_seen time | Kept in an in-memory store with an expiry |
| `connections` | user_id → list of (device_id, chat server) | Which server each device is connected to, in an in-memory store |

The message store is a wide-column [key-value store](../02-building-blocks/key-value-store.md): the data is huge, keeps growing, is written as often as it's read, and is almost always read as "recent messages of one conversation". A relational database could do it, but would need sharding early.

**Message IDs** must be unique and sort by time within a conversation, so every device shows the same order. A [Snowflake-style ID](../02-building-blocks/unique-id-generator.md) does both without a central counter. The client also sends its own `client_msg_id`, so a message retried after a dropped connection is stored only once.

## High-level design

![Clients talk HTTP to stateless API servers and hold a WebSocket to a stateful chat server; chat servers use the connection registry, the message store, presence servers, and the push notification service for offline users](diagrams/chat-system-architecture.drawio.svg)

The only stateful part is the chat servers' open connections; everything they need to look up lives in shared stores, so any chat server can deliver to any user.

1. **Log in:** the client calls the API servers over HTTP. **Service discovery** picks a chat server for it, close to the user and not overloaded, using the list of live chat servers kept in a coordination service such as ZooKeeper.
2. **Connect:** the client opens a WebSocket to that chat server. The chat server records the connection in the **connection registry** and tells the presence servers the user is online.
3. **Send:** the client sends a message over its WebSocket. The chat server gives it an ID, writes it to the message store, and acknowledges it to the sender.
4. **Deliver:** the chat server looks up the recipient's devices in the registry and passes the message to each device's chat server, which pushes it down the WebSocket. A recipient with no connected device gets a push notification instead.
5. **Catch up:** on reconnect, each device asks for every message newer than its cursor, conversation by conversation.

## Deep dives

### Keeping a connection open

The server has to send messages to the client without being asked, which plain request-response HTTP can't do.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Short polling | The client asks "anything new?" every few seconds | Works everywhere | Most requests return nothing; messages wait up to one interval |
| Long polling | The server holds the request open until there's a message or a timeout | Fewer empty answers; near real time | A new request after every message; hard for the server to tell a client has gone |
| Server-sent events | One long HTTP response the server keeps writing to | Simple, standard in browsers | One direction only: sending still needs separate requests |
| WebSocket | One TCP connection upgraded from HTTP, open in both directions | Lowest latency; one connection for sending and receiving | Stateful servers; connections must be balanced and re-established after failures |

**Choice:** WebSocket for messages, presence and typing indicators. Everything else (log in, profile, group settings, history) stays on ordinary HTTP to stateless API servers, which are easier to scale and cache.

### Delivering a message to the right server

![A message from user A goes through chat server 1, gets an ID and is stored, then is pushed through chat server 2 to user B if B is online, or sent as a push notification if not](diagrams/chat-system-message-flow.drawio.svg)

The store write comes before delivery, so an acknowledged message survives even if every delivery attempt fails.

User A is connected to chat server 1, and user B to chat server 2. Server 1 needs a way to reach B.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Broadcast | Server 1 sends the message to every chat server; the one holding B delivers it | No lookup | 180 copies of every message: doesn't scale |
| Connection registry | An in-memory store maps each user's devices to their chat servers; server 1 looks B up and calls server 2 | One hop; cheap lookups | The registry must be updated on every connect and disconnect, and can be briefly wrong |
| Publish and subscribe per user | Each chat server subscribes to a channel for each user connected to it; server 1 publishes to "user B" | No explicit lookup; handles several devices naturally | Millions of channels in the pub/sub system |

**Choice:** a connection registry with an expiry on each entry that the chat server keeps refreshing, so entries for a crashed server vanish on their own. If the delivery call fails or B has just moved servers, nothing is lost: the message is already stored, and B's device will fetch it by its cursor.

### Group messages

For a group of 200, one sent message must reach up to 200 people on several devices each.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Copy into each member's inbox | Write one copy per member; each device reads its own inbox | Reading is simple | 200 writes per message, and 200 copies stored |
| One log per conversation | Write the message once; each device reads the conversation after its cursor | One write, one copy | A device must check each of its conversations when it reconnects |

**Choice:** one log per conversation, with the fan-out applied only to the *notification*: the chat server looks up the members and pushes the message to whichever of their devices are online, or sends push notifications to the rest. A 200-member limit keeps this fan-out small; much larger groups (broadcast channels with thousands of members) would be read on demand instead of pushed.

### Several devices and ordering

- Each device keeps its own cursor per conversation: the highest message ID it has. On reconnect it asks for messages after that ID, so a phone that was off all day catches up without the server tracking what it missed.
- Messages are shown in message-ID order, not arrival order, so two devices that received messages in a different order still show the same list.
- A message sent from the phone also appears on the laptop: the sender's other devices are delivery targets like the recipient's.
- **Delivery is at least once:** a chat server can deliver a message and then crash before recording it, so the device may receive it twice. The device ignores message IDs it already has.

### Online presence

- **On connect,** the user is online. **On log out,** offline, with a "last seen" time.
- **Connections drop all the time** on mobile networks (a tunnel, a lift). Marking the user offline on every drop would make their status flicker. Instead the client sends a small heartbeat every 10 seconds, and the user goes offline only when no heartbeat arrives for 30 seconds.
- **Who hears about it:** a status change is published to the user's friends who are online. For a user with many contacts, or a big group, status is fetched only when someone opens the chat, not pushed.

## Bottlenecks and trade-offs

- **What breaks first:** connections. A chat server holds tens of thousands of them, and a deploy or crash drops them all at once; spread reconnects with random backoff so they don't hit service discovery and the remaining servers in one wave.
- **What fails:** a chat server. Its clients reconnect through service discovery to another server and catch up by cursor; nothing acknowledged is lost because the store write came first.
- **Hot conversations:** a very active group puts all its writes on one partition of the message store. Split very large conversations by time bucket (conversation and month) as the partition key.
- **What to monitor:** time from send to delivery, open connections per server, reconnect rate, failed deliveries, push notification failures.
- **At ten times the scale:** more chat servers in more regions, users connected to the nearest region, conversations' messages replicated between regions; media moves to object storage with the message holding only a link.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5 min | One-to-one and groups, group size, devices, presence, offline delivery, history. Estimate messages per second, storage and connections |
| 2. Propose a high-level design and get buy-in | 12 min | WebSocket vs polling, stateful chat servers, stateless API servers, message store, push notifications |
| 3. Deep dive | 23 min | Offer message delivery first (registry, store before deliver, at least once), then several devices and ordering, then groups, then presence |
| 4. Wrap up | 5 min | Reconnect storms, chat server failures, hot conversations, media and encryption as next steps |

## Follow-up questions

1. How would you add photos and videos?
2. How do "delivered" and "read" receipts work?
3. A chat server with 50,000 connections is restarted for a deploy. What happens, and how do you make it smooth?
4. What changes if the product needs end-to-end encryption?

<details>
<summary>Answers</summary>

1. The client uploads the file to object storage (through a pre-signed URL, so the bytes don't pass through chat servers), and sends an ordinary message containing the file's link, size and a small thumbnail. A CDN serves the files.
2. When the recipient's device receives a message it sends a "delivered" event, and when the chat is opened, a "read" event with the highest message ID seen. These go to the sender like small messages. In groups, store the per-member read position and show counts rather than sending every event to everyone.
3. Its users are disconnected and reconnect elsewhere. Make it smooth by draining: stop sending new users to the server, ask connected clients to reconnect gradually over a few minutes, then restart it. Clients reconnect with random backoff and catch up by cursor.
4. Messages are encrypted on the sender's device with keys only the recipients' devices hold, so the server stores and forwards ciphertext it can't read. Server features that read text (search, spam filtering, previews in notifications) must move to the devices or go away, and each device needs its own keys, which complicates multi-device sync.

</details>

## Self-check

1. Why do messages use a WebSocket while log in and history use plain HTTP?
2. Why is the message written to the store before it's delivered to the recipient?
3. User B's phone was offline for six hours. How does it get the messages it missed, without the server keeping a list of what each device missed?
4. Why can a device receive the same message twice, and what does it do about it?
5. Why does a user's status not switch to offline the moment their connection drops?
6. Why is the message store partitioned by conversation, and not by sender?

<details>
<summary>Answers</summary>

1. Messages must flow from the server to the client at any time with low latency, which needs a connection that stays open both ways. Log in, profile and history are ordinary request-response calls that are easier to scale, cache and retry on stateless servers.
2. Once stored, the message can be acknowledged and can't be lost, whatever happens to the delivery: if the recipient's server is down or the recipient is offline, the device fetches it later from the store.
3. The phone remembers the highest message ID it has in each conversation. On reconnect it asks for messages with a higher ID in each conversation and gets everything it missed, in order.
4. Delivery is at least once: a server can deliver a message and crash before recording that, so it gets delivered again, or a resend after a dropped connection repeats it. The device keeps message IDs and ignores one it already has.
5. Mobile connections drop briefly all the time. Waiting for missed heartbeats (30 seconds here) before marking the user offline stops their status flickering every time they go through a tunnel.
6. The main read is "recent messages in this conversation". Partitioning by conversation puts them together, sorted by message ID, so that read touches one partition. Partitioning by sender would scatter one conversation across many partitions.

</details>

## Related

- [Unique ID generator](../02-building-blocks/unique-id-generator.md): sortable message IDs without a central counter.
- [Key-value store](../02-building-blocks/key-value-store.md): the kind of store that holds the message history.
- [Notification system](notification-system.md): delivering push notifications to offline users.
- [News feed](news-feed.md): the same fan-out question, for posts instead of messages.
- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): queues between chat servers and the notification service.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): why the rest of the system stays stateless while chat servers can't.
- [File storage and sync](file-storage-sync.md): long-lived connections that tell clients about changes.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 12: Design a chat system.
- [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455): the opening handshake over HTTP and the two-way framing.
- [The WebSocket API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API): using WebSockets from a browser.
- [Building Mobile-First Infrastructure for Messenger (Engineering at Meta)](https://engineering.fb.com/2014/10/09/production-engineering/building-mobile-first-infrastructure-for-messenger/): how Messenger moved from pulling conversations to a snapshot followed by delta updates pushed over MQTT, with the same per-user sequence of updates streamed to devices and to storage.
- [Firebase Cloud Messaging (Firebase docs)](https://firebase.google.com/docs/cloud-messaging) and [User Notifications (Apple developer docs)](https://developer.apple.com/documentation/usernotifications): the push notification services that reach offline Android and iOS devices.
- [Apache ZooKeeper](https://zookeeper.apache.org/): a coordination service for keeping the list of live chat servers.
- [Signal documentation](https://www.signal.org/docs/): the protocols behind end-to-end encrypted messaging.
