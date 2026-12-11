---
title: File storage and sync
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 15
status: draft
last_reviewed:
---

# File storage and sync

> **TL;DR:** Each device runs a sync client that splits files into **blocks**, uploads only blocks the server doesn't already have, and then **commits** the file's new list of blocks to a strongly consistent **metadata database**. Every commit is appended to a per-folder **change log**; a **notification service** tells the user's other devices (by long polling) that something changed, and they pull the changes since their last position in the log and download the missing blocks. The decisions that matter most are keeping metadata strictly consistent, so two devices never disagree about a file, and resolving edits that race: the first commit wins and the other becomes a conflicted copy.

## Requirements

**Functional**

- "Which features?" Upload and download files, sync them across a user's devices, keep older versions, share folders with other users, and notify devices when something changes.
- "Which clients?" Desktop sync clients, phones and a web app.
- "Any file type? Any size limit?" Any type, up to 10 GB per file.
- "Must files be encrypted?" Yes, at rest and in transit.
- "Can several people edit the same document at the same time?" Not in real time: live collaborative editing is out of scope. Two people saving the same file at about the same time must be handled.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 100 million registered users, 20 million daily; 15 GB free per user |
| Durability | A file, once uploaded, is never lost |
| Consistency | Every device sees the same metadata; no device shows a file that half exists |
| Sync speed | A small change reaches the user's other online devices within a few seconds |
| Bandwidth | Send as few bytes as possible, especially on mobile data |
| Availability | Sync keeps working through server failures; devices catch up after being offline |

**Out of scope:** live co-editing of documents, full-text search inside files, and previews.

## Estimation

| Assumption | Value |
|---|---|
| Registered users | 100 million |
| Daily active users | 20 million |
| Devices per user | 2.5 |
| Files added or changed per user per day | 3 |
| Average file size | 1 MB |
| Share of quota actually used (assumption) | 10% |
| Files per user | 500 |

- **Writes:** 20 M × 3 = 60 M commits a day ÷ 10⁵ ≈ **600 per second**, about 1,500 at peak.
- **Reads:** every commit is pulled by about 1.5 other devices, so about 900 change pulls a second, plus downloads.
- **Upload traffic:** 60 M × 1 MB = **60 TB a day** if whole files are sent; much less with delta sync, since most changes touch a few blocks.
- **Storage:** 100 M × 15 GB = 1.5 EB allocated, but at 10% use about **150 PB**, before replicas and old versions.
- **Metadata:** 100 M users × 500 files = 50 billion file rows; at about 500 bytes each with their versions and block lists, roughly **25 TB**. Too big for one database: shard it.
- **Notification connections:** of 50 M devices, perhaps 20 M are online at peak, each holding an open connection. At several hundred thousand idle connections per server (rule of thumb), that's on the order of **50 servers**.

## API and data model

```http
POST /v1/blocks/missing        {hashes: ["a1f…", "9c0…", …]}        → {missing: ["9c0…"]}
PUT  /v1/blocks/{hash}         (compressed, encrypted block bytes)
POST /v1/files/commit          {namespace, path, base_version: 7, blocks: ["a1f…", "9c0…", …]}
→ 200 {version: 8}  or  409 {conflict, latest_version: 8}

GET  /v1/changes?namespace=…&cursor=81234     → {changes: [...], cursor: 81240}
GET  /v1/notify?cursors=…                     (long poll: returns when anything changed)
GET  /v1/blocks/{hash}
GET  /v1/files/{id}/versions
```

| Table | Fields | Notes |
|---|---|---|
| `namespaces` | id, owner, type (personal root or shared folder) | The unit of sharding and of the change log |
| `files` | id, namespace_id, path, latest_version, deleted | One row per file |
| `file_versions` | file_id, version, block_hashes (in order), size, device_id, created_at | Never updated: a new version is a new row |
| `blocks` | hash, size, storage_key, ref_count | A block is stored once, however many files use it |
| `changes` | namespace_id, seq, file_id, version, kind | The change log each device reads from its cursor |
| `devices` | id, user_id, push_token, cursors | Where each device has read up to |

Metadata lives in a relational database, **sharded by namespace**, so a commit and its change-log entry are written in one transaction on one shard.

## High-level design

![Each device's sync client sends blocks to the block service, which stores them in object storage, and commits metadata through the API servers to the sharded metadata database; each commit goes into the change log, and the notification service tells the user's other devices to pull the changes](diagrams/file-storage-sync-architecture.drawio.svg)

Blocks and metadata take separate paths: blocks are large and can be stored in any order, while metadata is small and must change in one consistent step.

1. **Watch:** the sync client notices a file was created or changed on the device.
2. **Split and hash:** it cuts the file into blocks (up to 4 MB) and hashes each one.
3. **Upload what's missing:** it asks the block service which hashes the server lacks, then compresses, encrypts and uploads only those blocks to object storage.
4. **Commit:** it sends the file's new block list with the version it started from. If that is still the latest, the metadata database writes a new version and a change-log entry in one transaction.
5. **Notify:** the notification service wakes the long-poll connections of the user's other devices (and of everyone the folder is shared with).
6. **Pull:** each device reads the change log from its cursor, sees the new version, downloads only the blocks it doesn't already have, and rebuilds the file.

A device that was offline simply reads the change log from its old cursor when it comes back, so nothing is lost while it's away.

## Deep dives

### Blocks and delta sync

Re-uploading a 200 MB file because one paragraph changed wastes bandwidth and time. Splitting files into blocks lets the client send only what changed.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Whole files | Every change uploads the whole file | Simple | Huge waste for big files with small edits |
| Fixed-size blocks | Cut every 4 MB; upload blocks whose hash changed | Simple; works well for edits in place | Inserting a byte near the start shifts every later block, so they all look changed |
| Content-defined blocks | A rolling hash picks cut points from the content itself, so they move with the data | An insertion changes only the blocks around it | More CPU on the client; variable block sizes |
| Byte-level diff (rsync-style) | Compare rolling checksums of the old and new file and send only the differing bytes | Fewest bytes | Needs both versions and more CPU; harder to combine with deduplication |

**Choice:** content-defined blocks with a 4 MB maximum. Each block is compressed (with a method suited to its file type) and encrypted before upload. Because blocks are named by their hash, a block that already exists anywhere in the user's account is never uploaded or stored twice (**deduplication**).

### Strongly consistent metadata

If one device sees version 8 of a file and another sees a block list that points at blocks not yet uploaded, users see broken files. Metadata must change in one step, and every device must agree on the order of changes.

- **A relational database** gives transactions: the new `file_versions` row, the `files.latest_version` update and the `changes` entry are written together or not at all.
- **Commit only after blocks exist:** the commit is accepted only when every block in the list is stored, so no device ever sees a version it can't download.
- **Optimistic concurrency:** the commit carries `base_version`. The database updates the file only if `latest_version` still equals it; otherwise it returns a conflict.
- **Caches** in front of the metadata are invalidated in the same request path as the write, so a device never reads an older cached version after the commit.
- **Sharding by namespace** keeps all of a folder's files and its change log on one shard, so a commit never needs a transaction across shards.

### Edits that race: conflicts

Two devices edit `report.docx` from version 7. Device A commits first and creates version 8. Device B's commit, also based on version 7, now fails.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Last writer wins | B's commit replaces A's | Simple | A's work silently disappears |
| First writer wins, conflicted copy | B's version is saved next to it as "report (conflicted copy from B's laptop).docx" | Nothing is lost; the user decides | The user must merge by hand |
| Merge automatically | The server merges both edits | No work for the user | Only possible for formats the server understands, which isn't true of arbitrary files |

**Choice:** first writer wins, and the loser becomes a conflicted copy. Real merging belongs to collaborative editors, which are out of scope.

### Telling devices about changes

| Option | How it works | Good | Bad |
|---|---|---|---|
| Polling | Each device asks "anything new?" every 30 seconds | Simple | Slow to notice changes, and millions of empty requests |
| Long polling | The device sends a request the server holds open until something changes or a timeout passes, then reconnects | Near-instant, works through firewalls and proxies, one-way is enough | A reconnect burst after a server fails |
| WebSocket | A two-way connection kept open | Instant and two-way | Two-way isn't needed here; more state per connection |

**Choice:** long polling. The notification carries no file data, only "this namespace changed"; the device then reads the change log. That keeps notifications tiny, and a missed notification costs only a delay, because the next pull from the cursor catches up anyway.

![Syncing one edit: device A uploads the missing blocks and commits with its base version; the commit writes a new version and a change-log entry; the notification wakes device B, which reads the change log from its cursor and downloads only the blocks it lacks](diagrams/file-storage-sync-edit-flow.drawio.svg)

Device B never receives file data in the notification; it learns what changed from the change log and fetches only the blocks it doesn't already have.

### Saving storage

- **Deduplicate blocks** by hash, at least within each account, so a copied file costs only metadata.
- **Limit old versions:** keep every version for 30 days, then thin them out (one a day, then one a week), and cap the number per file. A file saved every few seconds shouldn't keep thousands of versions.
- **Move cold data to cheaper storage:** blocks not read for months go to a colder storage class, which costs far less but takes longer to read.
- **Delete unreferenced blocks** when their reference count falls to zero, after a delay in case a commit still needs them.

### Handling failures

| Failure | What happens |
|---|---|
| Block upload fails midway | The client retries that block; blocks already stored are kept |
| API or block server dies | Stateless: the load balancer sends requests to others; unfinished work is retried by the client |
| Metadata primary dies | A replica is promoted; commits pause for seconds, then continue |
| Object storage in one region fails | Blocks are replicated to another region and read from there |
| Notification server dies | Its devices reconnect to other servers, spread out with random delays so they don't all reconnect at once |
| A device is offline for weeks | It reads the change log from its cursor; if the log has been trimmed past it, it does a full comparison of its files against the server |

## Bottlenecks and trade-offs

- **What breaks first:** the metadata database, under commits and change pulls. Shard by namespace, and keep the change log compact.
- **Huge shared folders:** one folder shared with 50,000 people makes every commit wake 50,000 connections. Batch notifications per folder and let clients pull on a delay.
- **Reconnect storms:** a failed notification server drops hundreds of thousands of connections at once; jittered reconnects spread them out.
- **What to monitor:** time from commit to other devices updated, conflicts per day, bytes uploaded per commit (to see whether delta sync works), commit errors and change-log lag.
- **At ten times the scale:** more metadata shards, regional block storage close to users, and tiered storage for old versions.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5–8 min | Features (upload, download, sync, versions, sharing, notifications), file size, scale. Estimate commits per second, storage and open connections |
| 2. Propose a high-level design and get buy-in | 10 min | Client, block service and object storage, API and metadata database, change log, notification service; the upload and download flows |
| 3. Deep dive | 20–25 min | Offer blocks and delta sync first, then strongly consistent metadata and conflicts, then notifications and offline devices |
| 4. Wrap up | 5 min | Storage savings, failures, huge shared folders, metrics |

## Follow-up questions

1. How would you let someone share a single file through a public link?
2. Files must be encrypted so that even the company can't read them. What does that break?
3. A user's laptop was offline for two months. How does it catch up, and what if the server no longer has its old change-log position?
4. How would you support two people editing the same document live, together?

<details>
<summary>Answers</summary>

1. Create a share record with a long random token and the permissions (view or edit, expiry). The link carries the token; the API checks it and serves the file's latest version, or a fixed version if the share was made that way.
2. With client-side, end-to-end encryption, blocks are encrypted with keys only the user's devices hold. The server can no longer deduplicate across users (the same file encrypts differently), make previews or search inside files, and a user who loses every device and their recovery key loses their files.
3. It asks for the changes since its saved cursor and applies them in order. If the log has been trimmed beyond that cursor, the server says so, and the client falls back to a full comparison: it lists the server's current files with their block hashes and reconciles them with its local copy, turning local edits that collide into conflicted copies.
4. That's a different design: edits are sent as small operations (insert this text here) to a document server that orders them and sends them to everyone, using operational transformation or conflict-free data types so edits made at the same moment combine correctly. Block-level file sync can't do that.

</details>

## Self-check

1. Why does the client ask which blocks are missing before uploading?
2. Why does inserting one byte at the start of a file defeat fixed-size blocks but not content-defined blocks?
3. What does `base_version` in a commit protect against, and what happens when it doesn't match?
4. Why is the metadata kept in a relational database while the blocks are kept in object storage?
5. Why can a notification be as small as "this folder changed"?
6. How does a device that was offline for a day get every change it missed?

<details>
<summary>Answers</summary>

1. So that blocks the server already has, from an earlier version or another file, aren't sent again. Only new blocks travel, which saves bandwidth and time, and storage is deduplicated.
2. With fixed-size blocks, the insertion shifts every following byte, so every block boundary moves and every block's hash changes. Content-defined blocks put their boundaries where the content matches a pattern, so the boundaries move along with the content and only the block containing the insertion changes.
3. It protects against overwriting a change the device never saw. If the file's latest version is no longer the one the device started from, the commit is rejected, and the device's version is saved as a conflicted copy instead.
4. Metadata needs transactions and strict consistency: a version, its block list and its change-log entry must appear together. Blocks are large, never change once written, and are addressed by hash, which is exactly what object storage does cheaply and durably.
5. Because the device then reads the change log from its own cursor, which tells it exactly what changed. The notification only has to wake it up, and a lost notification just means the device notices on its next pull.
6. It kept the cursor of the last change it applied. When it comes back online, it asks for every change after that cursor, applies them in order and downloads the missing blocks.

</details>

## Related

- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): sizing storage, commits and open connections.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): sharding the metadata and keeping the web tier stateless.
- [Transactions and ACID](../../backend/09-more-about-databases/transactions-and-acid.md): writing a version and its change-log entry in one step.
- [Caching basics](../../backend/04-caching/caching-basics.md): invalidating cached metadata after a commit.
- [Data replication](../../backend/16-scaling-databases/data-replication.md): promoting a replica when the metadata primary fails.
- [Video streaming platform](video-streaming.md): another design built on large, resumable uploads to object storage.
- [Notification system](notification-system.md): sending changes and shares to devices.
- [Chat system](chat-system.md): long-lived connections, and syncing state across a user's devices.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 15: Design Google Drive.
- [The rsync algorithm (Tridgell and Mackerras)](https://rsync.samba.org/tech_report/): rolling checksums for sending only the parts of a file that changed.
- [RFC 6202: Known Issues and Best Practices for the Use of Long Polling and Streaming in Bidirectional HTTP](https://www.rfc-editor.org/rfc/rfc6202): how long polling works and where it falls short.
- [RFC 6455: The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455): the two-way alternative to long polling.
- [Uploading and copying objects using multipart upload (Amazon S3 docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html): uploading large objects in independently retried parts.
- [Upload file data (Google Drive API docs)](https://developers.google.com/drive/api/guides/manage-uploads): simple, multipart and resumable uploads in a file storage API.
- [Understanding and managing Amazon S3 storage classes (Amazon S3 docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html): moving rarely read data to cheaper, colder storage.
