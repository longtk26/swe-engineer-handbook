---
title: Video streaming platform
track: system-design
section: 03-case-studies
group: Case study
source: System Design Interview, vol. 1, chapter 14
status: draft
last_reviewed:
---

# Video streaming platform

> **TL;DR:** Creators upload large video files straight to object storage through pre-signed, resumable uploads. A queue-driven **transcoding pipeline** cuts each video into short segments and encodes them in parallel into several resolutions and bitrates. Viewers stream those segments from a **CDN** with adaptive bitrate streaming (HLS or DASH), so the player switches quality as the network changes. The decision that matters most is cost: video egress dominates the bill, so popular videos go to the CDN while the long tail is served from cheaper origin storage, and rarely watched videos get fewer encodings.

## Requirements

**Functional**

- "Which features matter most?" Upload a video, and watch a video. Comments, likes, search and recommendations are out of scope.
- "Which clients?" Phones, browsers and smart TVs, so every video must play on many devices and screen sizes.
- "How big can an upload be?" Up to 10 GB.
- "Which resolutions?" From 240p up to 1080p, chosen automatically by the player.
- "Must videos be protected?" Yes: only signed-in viewers with access can watch, and paid content needs copy protection.
- "Viewers in many countries?" Yes, worldwide.

**Non-functional**

| Need | Target |
|---|---|
| Scale | 20 million daily viewers watching 40 minutes each; 200,000 uploads a day |
| Latency | Playback starts within about 2 seconds; no stalls on a stable connection |
| Availability | Watching keeps working when a region fails; uploads can be retried |
| Processing time | A 5-minute video is watchable within a few minutes of upload |
| Durability | Uploaded videos are never lost |
| Cost | Kept under control: bandwidth is the largest bill |

**Out of scope:** live streaming, recommendations, comments and search.

## Estimation

| Assumption | Value |
|---|---|
| Daily viewers | 20 million |
| Minutes watched per viewer per day | 40 |
| Average streaming bitrate (rule of thumb for mixed SD and HD) | 3 Mbps |
| Uploads per day | 200,000 |
| Average upload (a 5-minute video from a phone) | 400 MB |
| Encoded versions, all resolutions together (rule of thumb) | about half the size of the upload |
| CDN price per GB (assumption for a large contract) | 1 cent |

- **Watching:** 20 M × 40 min = 800 M minutes a day. One minute at 3 Mbps is 3 × 60 = 180 Mb ≈ 22 MB, so about **18 PB a day** leaves the system. Spread over 10⁵ seconds that's 180 GB/s, about **1.5 Tbps** on average and twice that at peak. Only a CDN can serve this.
- **CDN cost:** 18 PB = 18 million GB × 1 cent ≈ **$180,000 a day**. This number drives the cost decisions below.
- **Uploads:** 200,000 ÷ 10⁵ ≈ **2 uploads per second**, about 5 at peak, and 200,000 × 400 MB = **80 TB a day** coming in.
- **Storage:** encoded versions add about 40 TB a day, roughly **15 PB a year**. Originals add another 80 TB a day; keep them in cold storage so videos can be re-encoded later.
- **Metadata:** 200,000 new rows a day is small for any database. The hard parts are the bytes, not the rows.

## API and data model

```http
POST /v1/videos                         {title, size_bytes}
→ 201 {video_id, upload_id, part_urls: [pre-signed URL for each 16 MB part]}

PUT  <pre-signed part URL>              (the client sends bytes straight to object storage)
POST /v1/videos/{id}/complete           {upload_id, parts: [{number, etag}]}
→ 202 {status: "processing"}

GET  /v1/videos/{id}
→ 200 {title, status, duration_s, thumbnail_url, manifest_url}

GET  <CDN>/videos/{id}/master.m3u8      (the player then fetches segments from the CDN)
```

| Table or store | Fields | Notes |
|---|---|---|
| `videos` (relational, with replicas and a cache) | id, owner_id, title, status (uploading, processing, ready, failed), duration, created_at | Read on every watch: cached |
| `renditions` | video_id, resolution, codec, bitrate, manifest path | One row per encoded version |
| `transcode_tasks` | video_id, task, status, attempts, worker | Lets failed tasks be retried |
| Object storage: originals | `originals/{video_id}` | Cold storage class after processing |
| Object storage: encoded | `encoded/{video_id}/{rendition}/seg_00042.ts` and manifests | The CDN's origin |

## High-level design

![Upload path: the client gets pre-signed URLs from the API, uploads to object storage, and a queue starts the transcoding pipeline, which writes encoded segments and updates the metadata. Watch path: the client gets metadata from the API and streams segments from the CDN, which pulls from the encoded storage](diagrams/video-streaming-architecture.drawio.svg)

The video bytes never pass through the API servers: uploads go straight to object storage and viewers read from the CDN, so the API only handles small metadata requests.

**Upload**

1. The client asks the API to create a video. The API writes a `videos` row with status `uploading` and returns pre-signed URLs, one per part.
2. The client uploads the parts in parallel straight to object storage, retrying only the parts that fail.
3. The client calls `complete`. Object storage joins the parts, and an event goes on the transcoding queue.
4. The transcoding pipeline encodes the video (deep dive below), writes the segments and manifests to encoded storage, and adds the `renditions` rows.
5. The status becomes `ready`, and the creator is notified.

**Watch**

1. The player asks the API for the video's metadata and gets the manifest URL, signed for this viewer.
2. It downloads the manifest from the CDN, picks a starting quality, and fetches segments one after another.
3. The CDN serves cached segments from a server near the viewer. On a miss it fetches them from encoded storage (the origin) and keeps a copy.

## Deep dives

### Uploading large files

A 10 GB file over a phone connection will fail part-way at some point. Sending it through the API servers would also tie them up for minutes per upload.

| Option | How it works | Good | Bad |
|---|---|---|---|
| Upload through the API servers | The client posts the file to the API, which writes it to storage | Simple | API servers carry 80 TB a day; a failure restarts the whole file |
| Pre-signed URL, one request | The API signs a URL that lets the client write one object directly | API carries no bytes | Still all-or-nothing for large files |
| Pre-signed multipart upload | The file is split into parts (here 16 MB); each part has its own URL and can be retried alone; the parts are joined at the end | Parallel, resumable, no bytes through the API | The client must track parts; unfinished uploads must be cleaned up |

**Choice:** pre-signed multipart upload. In Amazon S3 a multipart upload can have up to 10,000 parts, so 16 MB parts cover files well beyond the 10 GB limit. Uploading to the nearest region (or an edge upload endpoint) shortens the round trips for creators far from the main region.

### The transcoding pipeline

A video straight from a phone is one large file in one format. To play everywhere it must be converted (**transcoded**) into several versions:

- **Codecs** compress the picture (H.264 plays almost everywhere; newer codecs such as VP9, HEVC and AV1 give smaller files for the same quality but cost more CPU to encode and aren't supported by every device).
- **Containers** wrap video, audio and metadata into a file (`.mp4`, or short `.ts` and `.m4s` segments for streaming).
- **A bitrate ladder:** the same video at 240p, 360p, 480p, 720p and 1080p, each at its own bitrate, so the player can choose.

![The transcoding pipeline: the original is inspected and split into video segments and audio, the video segments are encoded into each resolution in parallel, thumbnails and audio are made alongside, and everything is packaged into streaming segments and manifests](diagrams/video-streaming-transcoding-pipeline.drawio.svg)

Every encode task is independent, so a 5-minute video becomes dozens of small tasks that run at the same time on different workers.

How it runs:

1. **Inspect** the upload: is it a real, readable video? A broken file fails here, before any expensive work.
2. **Split** the video into segments of a few seconds, cut at **keyframes** (full frames that don't depend on earlier ones), so each segment can be encoded and played on its own. Split the audio off.
3. **Build a task graph** for this video: which resolutions, which codecs, thumbnails, a watermark if the creator wants one. Different creators can get different graphs.
4. A **scheduler** puts the tasks on a queue, highest priority first (short videos and big creators first, a full back-catalogue re-encode last).
5. **Workers** pull tasks, encode, write the result to temporary storage, and report back. A task that fails is retried on another worker; the video waits only for that one segment.
6. When every task is done, **package** the segments with manifests for streaming, write them to encoded storage, and mark the video `ready`.

Queues between the steps let each part scale on its own: when uploads spike, the queue grows and more workers start, instead of uploads slowing down.

### Adaptive bitrate streaming

| Option | How it works | Good | Bad |
|---|---|---|---|
| Download the whole file | The player fetches one MP4 | Simple | Long wait to start; one quality; wasted bytes if the viewer leaves early |
| Progressive download with range requests | The player fetches the MP4 bit by bit | Starts sooner | Still one quality for the whole video |
| Adaptive streaming (HLS or DASH) | A manifest lists every quality; the video is in short segments; the player chooses the quality for each segment from its measured bandwidth | Starts fast, adapts to the network, plain HTTP so CDNs cache it | Many small files and a manifest per quality |

**Choice:** adaptive streaming. HLS (defined in RFC 8216) and MPEG-DASH both work this way. A master manifest lists the qualities; each quality has its own list of segments. When the viewer's bandwidth drops, the next segments come from a lower quality, so the video gets blurrier instead of stopping. Packaging once in a shared segment format (CMAF) lets one set of files serve both HLS and DASH players.

### Keeping the CDN bill down

Viewing follows a **long tail**: a small share of videos gets most of the views, and most videos are rarely watched.

- **Serve the popular head from the CDN** and the long tail from origin servers in your own regions: those videos would rarely be in a CDN cache anyway.
- **Encode less for unpopular videos:** start with two or three qualities, and add the rest when a video gets popular. Very short videos can even be encoded when first requested.
- **Keep regional videos regional:** a video watched only in one country doesn't need copies on every continent.
- **At the largest scale,** streaming companies place their own cache servers inside internet providers' networks, which cuts transit costs.

### Protecting videos

- **Access:** the manifest and segment URLs are signed with an expiry, so a link copied out of one viewer's session stops working.
- **Encryption:** segments can be encrypted (HLS supports AES-128), with the key handed out only to authorised players.
- **DRM** (digital rights management) for paid content: the major systems are Apple FairPlay, Google Widevine and Microsoft PlayReady; a video is usually packaged for all three.
- **Watermarks:** a visible logo, or an invisible per-viewer mark that traces a leak back to an account.

### Handling errors

| Error | Kind | What happens |
|---|---|---|
| A part of the upload fails | Recoverable | The client retries that part |
| An encode task fails or its worker dies | Recoverable | Retried on another worker, a few times |
| The file isn't a valid video | Not recoverable | Stop all tasks, mark the video `failed`, tell the creator |
| An API server dies | Recoverable | Stateless: the load balancer sends requests elsewhere |
| The metadata primary dies | Recoverable | A replica is promoted |
| A CDN region has trouble | Recoverable | Traffic moves to other CDN locations, or a second CDN |

## Bottlenecks and trade-offs

- **What breaks first:** CDN cost and capacity, not servers. Watch the egress bill and the cache hit ratio.
- **Upload spikes** (an event everyone films): the queue absorbs them; add workers, and process short videos first so most creators wait little.
- **A video that goes viral** before the CDN has it: many cache misses hit the origin at once. Let the CDN collapse concurrent requests for the same segment into one origin fetch, and pre-load the CDN for videos from very large creators.
- **What to monitor:** time to first frame, rebuffering rate, the quality viewers actually get, transcoding queue length and time per video, and CDN hit ratio.
- **At ten times the scale:** more regions and CDN capacity, newer codecs to cut bytes per minute, and more aggressive tiering of the long tail.

## In 45 minutes

| Step | Time | What to cover for this problem |
|---|---|---|
| 1. Understand the problem and set the scope | 5–8 min | Upload and watch only, clients, file size, scale. Estimate egress bandwidth and CDN cost: that number shapes the design |
| 2. Propose a high-level design and get buy-in | 10 min | The two paths: pre-signed upload to object storage, queue, transcoding, encoded storage; metadata via the API and segments from the CDN |
| 3. Deep dive | 20–25 min | Offer the transcoding pipeline first (segments, task graph, parallel workers, retries), then adaptive streaming, then CDN cost |
| 4. Wrap up | 5 min | Errors, viral videos, content protection, metrics such as rebuffering rate |

## Follow-up questions

1. How would live streaming change this design?
2. How do you count views for millions of videos without overloading the metadata database?
3. A creator uploads from a train with a connection that drops every few minutes. What does the client do?
4. How would you take down a video for a legal reason everywhere within minutes?

<details>
<summary>Answers</summary>

1. Encoding must keep up in real time: the stream is cut into segments of a few seconds as it arrives and encoded on the fly, with no time to retry slowly. Latency from camera to viewer becomes a requirement, so segments get shorter, and the manifest keeps changing as new segments appear.
2. Don't write a row per view. Count in memory or in a stream (each server batches counts per video for a few seconds), aggregate in a stream processor, and update the stored count every minute or so. Exact counts aren't needed in real time.
3. It uploads in parts and remembers which parts succeeded. When the connection returns, it asks which parts the storage has and sends only the missing ones; the pre-signed URLs are renewed through the API if they expired.
4. Mark the video as removed in the metadata so the API stops handing out manifests, let the signed URLs expire quickly, and send a purge request to the CDN for the video's path. Then delete or lock the stored files.

</details>

## Self-check

1. Why should uploads go to object storage through pre-signed URLs, not through the API servers?
2. Why are videos split into short segments before encoding, and what makes a valid split point?
3. How does adaptive bitrate streaming keep playback going when a viewer's bandwidth drops?
4. In the estimation, what single number shows that a CDN is required, and why?
5. Name three ways to cut CDN cost, and the observation about viewing that they rely on.
6. A transcoding worker crashes halfway through a task. What happens to the video?

<details>
<summary>Answers</summary>

1. Video files are huge. Through the API, every byte would pass through servers meant for small requests, tying them up and making them a bottleneck. A pre-signed URL lets the client write straight to storage, with permission limited to one object and a short time, and multipart upload makes it resumable.
2. So many workers can encode different parts of the same video in parallel, and a failure only redoes one segment. Segments must start at a keyframe, a frame that doesn't depend on earlier frames, so each one can be decoded on its own.
3. The video exists in several qualities, all cut at the same points. The player measures how fast segments arrive and fetches the next segment from a lower quality when bandwidth drops, then moves back up when it recovers.
4. The outgoing bandwidth: about 1.5 Tbps on average. No reasonable fleet of origin servers in a few regions can send that, and viewers far from those regions would buffer.
5. Serve only popular videos from the CDN and the long tail from origin servers; encode fewer qualities for rarely watched videos; keep regional content in its region. They rely on the long tail: a few videos get most of the views.
6. The scheduler notices the task never finished (no completion report before a timeout) and puts it back on the queue for another worker. The other segments are unaffected, and the video becomes ready once that task succeeds.

</details>

## Related

- [Back-of-the-envelope estimation](../01-foundations/back-of-the-envelope-estimation.md): the bandwidth and cost numbers that drive this design.
- [Scaling from one server to millions of users](../01-foundations/scaling-from-one-server-to-millions-of-users.md): the CDN and queue steps, at their largest.
- [Message brokers: queues and event streams](../../backend/12-message-brokers/message-brokers-queues-and-event-streams.md): the queues between the transcoding steps.
- [Caching basics](../../backend/04-caching/caching-basics.md): caching the video metadata read on every watch.
- [Unique ID generator](../02-building-blocks/unique-id-generator.md): video IDs created without a central counter.
- [File storage and sync](file-storage-sync.md): another design built on large uploads to object storage.
- [Notification system](notification-system.md): telling creators their video is ready.

## References

- System Design Interview – An Insider's Guide, vol. 1 (Alex Xu), chapter 14: Design YouTube.
- [RFC 8216: HTTP Live Streaming](https://www.rfc-editor.org/rfc/rfc8216): the HLS format: master and media playlists, segments, and encryption of segments.
- [HTTP Live Streaming (Apple Developer)](https://developer.apple.com/streaming/): tools and guidance for packaging HLS streams.
- [Uploading objects with presigned URLs (Amazon S3 docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html): letting a client upload one object directly, with time-limited permission.
- [Uploading and copying objects using multipart upload (Amazon S3 docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html): splitting a large upload into parts (numbered 1 to 10,000) that are uploaded and retried independently.
- [Understanding and managing Amazon S3 storage classes (Amazon S3 docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html): cheaper storage classes for originals that are rarely read.
- [What is Amazon CloudFront? (AWS docs)](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html): how a CDN serves files from edge locations close to viewers.
