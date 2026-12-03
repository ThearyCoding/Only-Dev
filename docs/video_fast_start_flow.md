# Video Fast-Start Flow

Visual overview of how lesson videos are prepared on the backend and played almost instantly in the **Only Dev** Feed tab. For implementation status and benchmarks, see [`video_fast_start_plan.md`](video_fast_start_plan.md) and [`video_feed_work_summary.md`](video_feed_work_summary.md).

---

## 1. Backend & CDN Pipeline (Prepares videos before playback)

```mermaid
flowchart LR
    U["Instructor uploads video\n(R2 Presigned PUT)"] --> API["CoursesService\nstatus: 'uploaded'"]
    API -->|"lessonVideoAdded$"| Q["VideoQueueService\n(BullMQ / inline)"]
    Q --> W["Media Worker\n(ffmpeg + ffprobe)"]
    W -->|"Encode 360p / 540p / 720p\nfMP4 HLS (2 s segments) + poster.jpg"| R2["Cloudflare R2\nvideos/id/hls/version/"]
    W -->|"markReady + drop feed:sequence"| DB["MongoDB + Redis"]
    R2 -->|"Edge cache (HIT, 206 ranges)"| CDN["Cloudflare CDN"]
```

- **Queue drivers:** `bullmq` (Redis-backed, separate worker) in `uat`/`production`, `inline` in local `dev`.
- **Versioned HLS output:** `videos/<lectureId>/hls/<version>/` (`master.m3u8`, `v<n>/index.m3u8`, `init_<n>.mp4`, `seg_###.m4s`, `poster.jpg`) with `Cache-Control: public, max-age=31536000, immutable`.
- **Feed visibility:** New uploads stay hidden until `status: 'ready'` and `feed:sequence` is invalidated.

---

## 2. Mobile App Playback Flow (Cold start & instant swipes)

```mermaid
flowchart TD
    Tap["User taps Feed tab"] --> FeedAPI["1 request: GET /api/v1/feed\n(Redis feed:sequence cache)"]
    FeedAPI --> Poster["Show sharp poster.jpg immediately\n+ prefetch next 4 posters"]
    FeedAPI --> Player0["Start video #0 on 360p HLS\n(~150 KB first 2 s segment)"]
    Player0 -->|"bufferForPlaybackMs: 500 ms\n(Android fork applies config)"| Play0["First frame playing\n(~1.4 s iOS Wi-Fi)"]

    Play0 --> Pool["BetterPlayerPool (size 4)\nPreload +2 ahead / -1 behind\n(recycles out-of-window slots)"]
    Pool --> Swipe["User swipes to next video"]
    Swipe -->|"Already prepared (ttff = 0)"| Instant["Playing in ~270 ms\n(page animation only)"]
    Instant -->|"currentIndex >= items.length - 3"| More["loadMore() -> addAll()\n(endless paging, no reset)"]
```

- **HLS 360p first + 2 s segments:** The first download is ~150 KB instead of several megabytes, then adaptive bitrate (ABR) steps up to 540p/720p.
- **Single `/feed` request + sharp poster:** Eliminates `1 + N` API round trips and shows the video's first frame before playback begins.
- **Patched `BetterPlayerPool` + `BufferingConfiguration` fork:** Keeps the next 2 videos `prepared` (recycling out-of-window slots) and caps Android's buffer to `10 s` ahead / `0.5 s` to start (~75% less LTE data).
- **Cloudflare CDN (Phase 2 pending final domain):** Moves first-byte latency from R2 origin to the nearest edge (`cf-cache-status: HIT`).
