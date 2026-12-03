# Video Fast-Start Plan (TikTok-style Feed)

Make lesson videos start (almost) instantly in the Feed tab and on the course page.

**Targets**

| Metric | Target |
| :--- | :--- |
| First video, cold start (4G) | First frame **< 1 s** (poster shown immediately) |
| Swipe to next video | **< 200 ms** (already playing muted in the background) |
| Rebuffering during playback | Near zero |

---

## 📊 Status Overview

| Phase | Effort | Impact | Status |
| :--- | :---: | :---: | :---: |
| [0. Measure baseline](#phase-0--measure-baseline) | ½ day | Baseline | 🟡 Wi-Fi done, Android LTE done, iOS LTE pending |
| [1. Faststart + 720p re-encode](#phase-1--quick-fix-existing-videos) | 1 day | 🔥🔥🔥 | ✅ Done (dev) |
| [2. CDN + cache headers](#phase-2--cdn--cache-headers) | ½ day | 🔥🔥 | 🟡 Verified on `dpdns.org`; final domain switch pending |
| [3. `GET /api/v1/feed` endpoint](#phase-3--get-apiv1feed-endpoint) | 1–2 days | 🔥🔥 | ✅ Done |
| [4. App preload + buffering](#phase-4--app-preload--buffering) | ½ day | 🔥🔥🔥 | ✅ Done |
| [5. HLS processing pipeline](#phase-5--automatic-hls-processing-pipeline) | 3–5 days | 🔥🔥🔥 | ✅ Done (dev; uat/prod deploy pending) |
| [6. Re-measure & tune](#phase-6--re-measure--tune) | ½ day | Confirms gains | 🟡 Pre-CDN numbers recorded; final pending |

**Recommended order:** 0 → 1 → 2 → 4 → 3 → 5 → 6.
Phases 1 + 2 + 4 (~2 days) deliver most of the improvement; 3 + 5 make it scale.

---

## 🔎 Why it is slow today (measured 2026-11-30)

| Cause | Evidence | Effect |
| :--- | :--- | :--- |
| `moov` atom at end of file | `media.w3.org/.../sintel/trailer.mp4` (4.4 MB): atoms `ftyp, free, mdat, …moov` | Player must download the **whole file** before the first frame |
| Oversized files | `oceans.mp4` 23 MB @ 1080p; `View_From_A_Blue_Moon_Trailer-720p.mp4` 72.8 MB for 3 min | First seconds compete with a heavy stream |
| Third-party demo hosts | w3.org, plyr.io, zencdn, mdn | No control over latency, caching or format |
| Two-step feed load | `GET /courses` then `GET /courses/:id` per course | Two sequential round trips before the first video (fine on localhost, slow on mobile) |
| Shallow preload | Pool preloads 1 ahead / 1 behind, `prepared` (paused) mode | Fast swipes reach a cold player |

---

## 🎞️ Target Video Format

**HLS with fMP4 (CMAF) segments · H.264 + AAC · 2 s segments · 3 renditions.**

| Setting | Value | Why |
| :--- | :--- | :--- |
| Container | HLS (`master.m3u8`) + fMP4 segments (`.m4s`) | Native on iOS (AVPlayer) & Android (Media3); less overhead than `.ts`; DASH-compatible later |
| Video codec | H.264 (AVC), `high` profile, `yuv420p` | Hardware decode on every phone → fast start, low battery |
| Audio | AAC-LC, 96 kbps, 48 kHz, stereo | Universal |
| Segment length | 2 s | Tiny first download (~100–300 KB) |
| GOP / keyframes | Every 2 s, aligned across renditions (`-g 60 -keyint_min 60 -sc_threshold 0` @ 30 fps) | Clean bitrate switching, no stalls |
| Frame rate | ≤ 30 fps | Lessons don't need 60 fps |
| Poster | First frame JPEG/WebP, ~640 px | Shown instantly as placeholder |

**Bitrate ladder (landscape lessons):**

| Rendition | Resolution | Video bitrate | Use |
| :--- | :--- | :--- | :--- |
| 360p | 640×360 | 500 kbps | Fast start, weak networks |
| 540p | 960×540 | 1000 kbps | Typical 4G on a phone |
| 720p | 1280×720 | 2000 kbps | Wi-Fi / fullscreen |
| 1080p *(optional)* | 1920×1080 | 4000 kbps | Fullscreen course page only, if slide text looks soft |

**Not now:** HEVC (some cheap Androids lack hardware decode — add later as an extra rendition only), AV1 (hardware decode only on recent phones), DASH (no native iOS support).

---

## Phase 0 — Measure baseline

- [x] Log time-to-first-frame in `only_dev_app/lib/features/feed/provider/feed_provider.dart` using `BetterPlayerFeedController.metricsStream` (`PlayerFeedItemMetrics` has `timeToFirstFrame`, `wasPreloaded`, `rebufferCount`, `rebufferDuration`), e.g. `debugPrint('FEED_METRICS #${m.index} ttff=${m.timeToFirstFrame?.inMilliseconds}ms preloaded=${m.wasPreloaded} rebuffers=${m.rebufferCount}')`.
- [x] Measurement script: `only_dev_app/integration_test/feed_start_time_test.dart` (opens the Feed tab, times the first video, then 8 swipes; prints `BASELINE` lines). Logs `FEED_LOAD` / `FEED_METRICS` in the app too.
- [x] Record median start times on Wi-Fi (simulator, unthrottled) — see **Results**.
- [x] Test on throttled networks — **Android done** (2026-12-01) with `integration_test/tools/net_shaper.mjs`, see *Mobile-network results* (the emulator's own network presets do not throttle). iOS Network Link Conditioner (needs admin) still open.

**Done when:** baseline numbers are recorded.

---

## Phase 1 — Quick fix existing videos

Re-encode the current lesson videos so they never need a full download and are phone-sized.

**Tooling (done):**

- [x] `only_dev_api/scripts/reencode-seed-videos.mjs` (`npm run videos:reencode`): downloads each seed source, encodes H.264 ≤720p (never upscales), ≤30 fps, 2 s GOP, AAC 96k, `-movflags +faststart`, extracts `poster.jpg`, **verifies `moov` comes before `mdat` and height ≤ 720**, then uploads to R2 as `videos/<key>/fast.mp4` + `videos/<key>/poster.jpg` with `Cache-Control: public, max-age=31536000, immutable`.
  Keys: `oceans`, `sintel`, `surf720p`, `surf576p`, `flower`, `friday` (stable — lecture IDs change on every re-seed).
- [x] Seed switch: when `SEED_VIDEO_BASE_URL` is set, `resolveSeedVideoUrls()` (`src/seed/seed.data.ts`, used by `seed.service.ts`) points lessons at the R2 copies and drops the external Mux HLS demo. Unset → demo URLs as before. Covered by tests in `seed.service.spec.ts`.

**To run (you):**

- [x] Install ffmpeg: `brew install ffmpeg` (or set `FFMPEG_PATH` / `FFPROBE_PATH`).
- [x] Dry run (encode + verify, no upload): `cd only_dev_api && npm run videos:reencode -- --dry-run`
- [x] Encode + upload: `npm run videos:reencode` (uses `.env.development`; `NODE_ENV=uat` → `.env.uat`).
- [x] Check an uploaded file is publicly readable (expect `200`, `Accept-Ranges: bytes`):
  ```bash
  curl -sI "$R2_PUBLIC_URL/videos/sintel/fast.mp4"
  ```
  ✅ 2026-11-30: all 6 videos + posters return `200`, ranges `206`, `Cache-Control: public, max-age=31536000, immutable`, moov first.
  (The earlier 403 came from a placeholder custom domain in `.env.development`; it now uses the bucket `onlydev` and its `r2.dev` URL.)
- [x] Add `SEED_VIDEO_BASE_URL=<R2_PUBLIC_URL>` to `only_dev_api/.env.development`, then `npm run seed`.
- [x] Re-run `integration_test/feed_start_time_test.dart` and fill the "After Phase 1" column.
- [ ] UAT / production: repeat with `NODE_ENV=uat` / `production` once those buckets and keys are configured.

**Run log (2026-11-30, dev bucket `onlydev`, ffmpeg 9.0.2):**

| Key | Source | Output | Resolution | Duration |
| :--- | ---: | ---: | :---: | ---: |
| `oceans` | 23.0 MB | 12.1 MB | 960×400 | 47 s |
| `sintel` | 4.4 MB (moov at end) | 3.6 MB | 854×480 | 52 s |
| `surf720p` | 72.8 MB | 49.6 MB | 1280×720 | 183 s |
| `surf576p` | 49.9 MB | 36.0 MB | 720×576 | 183 s |
| `flower` | 1.1 MB | 0.4 MB | 960×540 | 5 s |
| `friday` | 0.5 MB | 0.5 MB | 640×480 | 6 s |

All 18 seeded lessons now use `rawUrl` / `thumbnailUrl` on `pub-c7a2c45b465b414e915ffe5409a91c84.r2.dev` (later superseded by `hlsUrl` in Phase 5).

## Phase 2 — CDN + cache headers 🟡

- [x] Connect the R2 bucket to a Cloudflare custom domain (`media.onlydev.dpdns.org`) and add `npm run media:rewrite-host` (`only_dev_api/scripts/rewrite-media-host.mjs`) to migrate stored URLs.
- [ ] **Final domain + URL switch (pending):** office DNS blocks `*.dpdns.org` (and free domains are often filtered on corporate/ISP networks). Switch to a real domain on Cloudflare, set `R2_PUBLIC_URL` and `SEED_VIDEO_BASE_URL` in `only_dev_api/.env.<env>` (e.g. `.env.development`), and run `npm run media:rewrite-host -- --apply`.
- [x] Cloudflare **Cache Rules** (configured and verified `cf-cache-status: HIT` on `media.onlydev.dpdns.org`, ~2× faster first byte than `r2.dev`):
  - `*.m4s`, `*.mp4`, `*.jpg`, `*.webp`, `init.mp4` → Edge TTL 1 year, `Cache-Control: public, max-age=31536000, immutable`
  - `*.m3u8` → Edge TTL 60 s
- [x] Confirm byte-range support (must return `206 Partial Content`; re-verify after final domain switch):
  ```bash
  curl -sI -r 0-1 https://media.yourdomain.com/videos/<key>/fast.mp4
  # or for HLS segments:
  curl -sI -r 0-1 https://media.yourdomain.com/videos/<lectureId>/hls/<version>/v0/seg_000.m4s
  ```
- [ ] R2 bucket **CORS**: allow `GET`, `HEAD` from `*` (needed for Flutter Web).

**Done when:** a repeated request on the final domain shows `cf-cache-status: HIT`.

---

## Phase 3 — `GET /api/v1/feed` endpoint ✅ Done (2026-12-01)

One aggregated request instead of `1 + N` (follows the Screen Aggregation rule in `CLAUDE.md`).

### Backend (`only_dev_api`)

- [x] `src/features/feed/` (`controller/`, `service/`, `dto/`, `feed.module.ts`), registered in `app.module.ts`.
- [x] `@Public()` `GET /api/v1/feed?cursor=&limit=`; `@CurrentUser()` (when signed in) → `course.is_enrolled`.
- [x] `FeedQueryDto`: `cursor` (opaque, digits only), `limit` 1–30 (default 10); `limit=99` → 400.
- [x] Only `type: 'video'` lessons with `video.hlsUrl`, or legacy lessons (no `video.status`) with `video.rawUrl`. Since Phase 5, new uploads stay hidden until `status: 'ready'`.
- [x] Round-robin across published courses (most enrolled first): 1st lesson of every course, then the 2nd, …
- [x] Response (snake_case via `TransformInterceptor`): `items[]` with `id`, `lecture_id`, `section_id`, `title`, `description`, `section_title`, `video_url`, `poster_url` (lesson poster, falls back to course image), `blur_hash`, `duration_seconds`, `views`, `course { id, title, thumbnail_url, blur_hash, category_id, is_enrolled, instructor { id, full_name, avatar_url } }`, plus `next_cursor` (`null` on the last page).
- [x] Redis: **one** key `feed:sequence` (TTL 60 s) holds the whole interleaved sequence; every page and every user is a slice of it, and `is_enrolled` is applied after the cache read. (Changed from the per-page key `feed:page:<cursor>:<limit>`: one build serves all pages, and pages never overlap or skip when they come from different builds.) Built from at most 200 courses; beyond that, move to a precomputed feed collection.
- [x] Vitest `src/features/feed/service/feed.service.spec.ts` (6 tests): interleaving + skipping non-playable lessons, HLS preferred, cursor pagination, enrolled vs anonymous, cache hit (no DB queries), empty catalog.

### App (`only_dev_app`)

- [x] `lib/data/datasources/feed_remote_data_source.dart` + `lib/data/repositories/feed_repository.dart` (`locator<DioClient>()`, registered in `lib/di/dependency_injection.dart`, `feedRepositoryProvider` in `app_providers.dart`, `ApiEndpoints.feed`).
- [x] `FeedItem.fromMap` / `FeedPage.fromMap` (`lib/features/feed/model/feed_item.dart`): snake_case with camelCase fallback; items without a video URL are dropped.
- [x] `FeedNotifier.load()` → a single `FeedRepository.getFeed()` call (the `getCourses` + N × `getCourseById` calls are gone).
- [x] `FeedNotifier.loadMore()` when `currentIndex >= items.length - 3`, appended with `BetterPlayerFeedController.addAll(...)` (same controller, playback is not reset). When the server runs out of pages the feed **starts over** (ids get a `~<round>` suffix so the pool keys stay unique) → endless.
- [x] **Instant poster:** `_FeedPlaceholder` shows `poster_url` *sharp* with the same `BoxFit.contain` framing as the video (over a blurred copy + `blur_hash`), so the first frame replaces it seamlessly; the spinner only appears after 0.8 s. Posters of the next 4 items are downloaded ahead into the `CachedNetworkImage` disk cache (`DefaultCacheManager`).
- [x] `test/features/feed/feed_notifier_test.dart` (8 tests): parsing, one request on load + poster prefetch, `loadMore` appends without a new controller, wrap-around with unique ids, error paths, pool config, play/pause.
- [x] `integration_test/feed_start_time_test.dart` now swipes **12** times (was 8) to cross the first page.

**Done when:** one API request before the first frame, and the feed scrolls endlessly.

---

## Phase 4 — App preload + buffering ✅ Done (2026-12-01)

File: `only_dev_app/lib/features/feed/provider/feed_provider.dart`

- [x] **Pool bug fixed (root cause of "2 of 8 swipes preloaded")** — upstream `BetterPlayerPool` only preloads into a *free* slot and never recycles one, so after the first swipe the pool was full (previous / current / next) and the video after next was never prepared. Only Dev patch in `packages/better_player/lib/src/list/better_player_pool.dart`: when no slot is free, recycle the slot furthest outside `[active − preloadBackward, active + preloadForward]`. Regression test: `test/list/better_player_pool_test.dart` ("Only Dev: full pool recycles…", fails on the unpatched pool).
- [x] Pool configuration (`FeedNotifier.poolConfiguration`): `poolSize: 4`, `preloadForward: 2`, `preloadBackward: 1`, `preloadMode: prepared`.
  - Kept `prepared` instead of `muted`: with the pool fix every swipe already lands on a ready player (8/8), so silently *playing* two extra videos would only cost battery and data.
- [x] Buffering + cache on each `PlayerDataSource`: `BufferingConfiguration(minBufferMs: 2000, maxBufferMs: 10000, bufferForPlaybackMs: 500, bufferForPlaybackAfterRebufferMs: 1500)` (ExoPlayer / Android; AVPlayer on iOS manages its own buffer); cache 300 MB total, 60 MB per file, `preCacheSize: 2 MB`.
- [x] `preCache()` of item **+3** (one past the preload window), **Android only**, 1.5 s after the user settles on a video and only while it plays.
  - Not on iOS: there `preCache` downloads the **whole file** (up to 50 MB) — too much mobile data for a video the user may never reach. The +2 preload window already covers normal swiping.
- [ ] Check battery/data on a low-end Android device (preloads 3 players + 2 MB pre-cache per swipe).

**Done when:** swiping 3–4 videos quickly never shows a spinner on Wi-Fi or 4G.

---

## Phase 5 — Automatic HLS processing pipeline ✅ Done (2026-12-01, dev)

Every uploaded video becomes adaptive HLS automatically.

### Schema

- [x] `VideoSub` (`only_dev_api/src/features/courses/schemas/section.schema.ts`): `status?: 'uploaded' | 'processing' | 'ready' | 'failed'`, `processedAt?`, `errorMessage?`.
  - **No schema default** (deviation from the plan): *unset* means a legacy lesson whose `rawUrl` is already a fast-start MP4 (all seeded lessons). It stays playable and in the feed while it is converted, and a failed conversion only records `errorMessage`. New uploads are created with `status: 'uploaded'` by `CoursesService.addLessonToSection` and only reach the feed once `ready`.

### Queue + API

- [x] `bullmq` 5 (`npm i bullmq`), connection from `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD`.
- [x] `src/features/media/`: `VideoQueueService` (producer), `VideoProcessorService` (job), `LessonVideoRepository` (positional updates of the lesson inside its section), `FfmpegRunner`, pure argument builders in `ffmpeg/hls-ladder.ts`.
- [x] **Automatic:** `CoursesService.lessonVideoAdded$` announces every new lesson with a `rawUrl`; the media module subscribes and enqueues it (no circular module import).
- [x] `POST /api/v1/lessons/:id/video/process` (`courses:update_own`): re-process / retry. `GET /api/v1/lessons/:id/video/status` for an upload UI. Param validated by `LessonIdParamDto` (`@IsMongoId`).
- [x] Two drivers (`MEDIA_QUEUE_DRIVER`, default by `NODE_ENV`):
  - `bullmq` (uat / production): jobs in Redis, run by the separate worker.
  - `inline` (local dev — no Redis or Docker needed): same processor and retry policy inside the API process, one job at a time.

### Worker (separate process / Docker service)

- [x] `src/media-worker.ts` (`npm run worker:dev` / `worker:prod`), `MEDIA_WORKER_CONCURRENCY` (default 1). Image: `only_dev_api/Dockerfile.worker` (API build + `apk add ffmpeg`).
- [x] Job steps: download (R2 `GetObject` for our own objects, HTTP otherwise) → `ffprobe` (size, duration, audio) → HLS → poster → upload → `markReady` → drop `feed:sequence` → refresh course duration totals.
  - Ladder 360 / 540 / 720p (500k / 1000k / 2000k), sized on the **short side** (portrait phone videos stay sharp), never upscaled; a source clearly between rungs (e.g. 480p) also gets a rung at its own size.
  - `-force_key_frames expr:gte(t,n_forced*2)` (time-based, so 2 s segments for any frame rate) instead of `-r 30 -g 60`; `-fpsmax 30`; fMP4 segments, `independent_segments`; silent videos supported.
  - Output under a **versioned** prefix `videos/<lectureId>/hls/<version>/` (`master.m3u8`, `v<n>/index.m3u8`, `v<n>/init_<n>.mp4`, `v<n>/seg_###.m4s`, `poster.jpg`), all `Cache-Control: public, max-age=31536000, immutable` — a re-process never mixes old and new segments. Media files are uploaded 8 in parallel, playlists last.
- [x] Retries: 3 attempts, exponential backoff (30 s, 60 s); `failed` + `errorMessage` only after the final attempt.
- [x] `jenkins/Jenkinsfile.backend` builds and pushes `only_dev_api_worker` next to the API image (deploy line commented like the API one).
- [x] Backfill: `npm run videos:backfill-hls` (`-- --force`, `-- --only <ids>`); waits for completion with the inline driver.
- [x] Vitest (31 new tests): argument builder / ladder / probe parsing, processor (ready, versioned keys + content types, playlists last, legacy kept live, retry vs final failure, temp dir cleanup, deleted lesson), queue (driver choice, BullMQ job options, inline retries, one-at-a-time, auto-enqueue), feed visibility rules, `addLessonToSection` status + announce.
- [x] Old versions: a re-process leaves the previous `hls/<version>/` folder behind. `HlsCleanupService` deletes a version once a **newer** one has been live for `MEDIA_HLS_RETENTION_HOURS` (default 24 h, so nobody is mid-playback on it); versions newer than the current one (an upload in progress) are never touched. The version name is its base-36 creation time, so no extra state is stored. Runs hourly in the media worker (and in the API with the inline driver) over lessons processed in the last 7 days; `npm run videos:cleanup-hls [-- --grace-hours 0]` checks every lesson. Verified on dev: deleted the one replaced version (284 files), current version untouched.
- [ ] Deploy: run the worker image next to the API in uat / prod (needs Redis ≥ 6.2 there) and run the backfill once per environment.

### App

- [x] `Lecture.fromMap` prefers `hls_url` over `raw_url` (course pages); the feed API already returns HLS first.
- [x] Feed data sources: `.m3u8` → `VideoFormat.hls`, no file cache and no `preCache` (those only handle single files).
- [ ] Instructor upload UI: the app has no upload screen yet — when it gets one, poll `GET /api/v1/lessons/:id/video/status` and show "Processing…" until `ready`.
- [x] Watch positions are saved per lesson (`<user>_lecture_<id>_progress`) as well as per URL, so they survive the switch to HLS and later re-processing; positions saved by older app versions (URL keys only) are found by the lesson id stored inside them.

**Done when:** a new upload becomes HLS on its own and appears in the feed once `ready`.

---

## Phase 6 — Re-measure & tune

- [ ] Repeat Phase 0 measurements on the same devices and networks.
- [ ] If first frame is still slow: lower the bottom rendition to 360p @ 400 kbps.
- [ ] If slide/code text looks soft in fullscreen: add a 1080p @ 4000 kbps rendition (course page only).
- [ ] Record final numbers below.

---

## 📈 Results

How to read: **first video** = tap the Feed tab → first video playing (includes the API call).
**Swipe** = fling → next video playing (includes the ~300 ms page animation).
Measured with `integration_test/feed_start_time_test.dart` on an iPhone 16 Pro simulator (iOS 18.6), local API, Mac on Wi-Fi.

| Measurement | Network | Baseline (Phase 0) | After Phase 1 | After Phase 1+4 | After Phase 1+3+4 | After Phase 5 (HLS) | Final (Phase 6) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| First video, tab → playing | Wi-Fi, empty cache | **3438 ms** (feed ready 541 ms + player 2896 ms) | **1767 ms** (394 + 1371) | **1769–3016 ms** (median ≈ 2.3 s of 4 runs; network-bound → Phase 2) | **1351–1733 ms** (median 1636 of 3; feed request 62–80 ms) | **1350–1634 ms** (median 1400 of 3; feed request 24–48 ms) | |
| First video, tab → playing | Wi-Fi, warm cache | **2267 ms** (feed ready 278 ms + player 1987 ms) | **1631 ms** (270 + 1359) | **1950 / 1984 ms** | **1043 / 1937 ms** | **1969 ms** | |
| Swipe → playing (median of 8) | Wi-Fi, empty cache | **1227 ms** (min 577, max 5095) | **655 ms** (min 544, max 949) | **266–298 ms** (min 255, max 309) | **275–281 ms** (min 246, max 473) | **263–265 ms** (12 swipes, min 245, max 281) | |
| Swipe → playing (median of 8) | Wi-Fi, warm cache | **853 ms** (min 581, max 12428) | **681 ms** (min 577, max 1231) | **281 / 283 ms** (min 263, max 298) | **281–296 ms** over 12 swipes incl. page 2 (min 257, max 578) | **276 ms** (12 swipes, min 262, max 298) | |
| Swipes served from preload | Wi-Fi | **2 of 8** | 2 of 8 | **8 of 8** (every run) | **all** (8/8, and 12/12 across the page boundary) | **12 of 12** (every run) | |
| Rebuffers per 8 videos | Wi-Fi | 0 | 0 | 0 | 0 | 0 | |
| First video, tab → playing | LTE (throttled) | *pending* | *pending* | | | Android: **6.2–7.8 s** (pre-fork) / **6.5–11.2 s** (post-fork) → see *Mobile-network results* | |
| Swipe → playing (median) | LTE (throttled) | *pending* | *pending* | | | Android: **275–316 ms** (pre-fork) / **393–478 ms** (post-fork) → see *Mobile-network results* | |

### Baseline details (2026-11-30)

| Swipe | Video | Size | Empty cache | Warm cache |
| :--- | :--- | :---: | :---: | :---: |
| 0 → 1 | `sintel/trailer.mp4` (*moov at end*) | 4.4 MB | 577 ms | **12428 ms** |
| 1 → 2 | `View_From_A_Blue_Moon_Trailer-720p.mp4` | 72.8 MB | **5095 ms** | 581 ms |
| 2 → 3 | `sintel/trailer.mp4` (*moov at end*) | 4.4 MB | 634 ms | 647 ms |
| 3 → 4 | `oceans.mp4` (1080p) | 23 MB | 1227 ms | 965 ms |
| 4 → 5 | `oceans.mp4` (1080p) | 23 MB | 2450 ms | 767 ms |
| 5 → 6 | `flower.mp4` | 1.1 MB | 1267 ms | 1134 ms |
| 6 → 7 | `friday.mp4` | 0.5 MB | 916 ms | 853 ms |
| 7 → 8 | `oceans.mp4` (1080p) | 23 MB | 651 ms | 666 ms |

### Mobile-network results (Android, 2026-12-01, all lessons on HLS)

Android 16 emulator (`Medium_Phone_API_36`, software GPU), `--flavor prod` (the `google-services.json` has no client for `com.onlydev.app.dev`, so the `dev` flavor does not build on Android), cold cache, 12 swipes. Network shaped with `integration_test/tools/net_shaper.mjs` (system HTTP proxy) — **the emulator's own `network speed` / `delay` presets turned out to have no effect** (2 MB downloaded in 1.3 s on "EDGE"), so runs using them count as unthrottled.

| Network | First video, tab → playing | Swipe → playing (median) | Worst swipe | Preloaded | Rebuffers | Video data per run (~90 s) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Unthrottled emulator (4 runs) | 3.8 / 4.3 / 4.6 / 5.3 s | 239–364 ms | 1.3 s | 12/12 | 0 | — |
| LTE, 12 Mbit/s ↓, 60 ms RTT (2 runs) | **6.2 / 7.8 s** | **275 / 316 ms** | 1.2 s | 12/12 | 0 | **64–66 MB** |
| Weak 4G / 3G, 1.5 Mbit/s ↓, 150 ms RTT (2 runs) | **8.8 / 12.1 s** | **338 / 554 ms** | 3.5 s | 12/12 | ~0 (10 ms) | 12–13 MB |

**Mobile takeaways:**
- **Swiping is protected** by preloading even on a weak network (every swipe lands on a prepared player, no stalls).
- **The first video is the weak spot** (6–12 s on mobile, vs ~1.4 s on the iOS simulator over Wi-Fi). Its startup competes for bandwidth with the two videos the pool starts preloading right behind it. → Next: start preloads only once the visible video is playing.
- **Data usage is too high on fast networks:** ~65 MB in a 90 s session on LTE (adaptive streaming picks 720p and every prepared player keeps buffering). → Next: cap how much a *preloaded* (not visible) player buffers and/or its quality (e.g. 360p until it becomes visible).
- The emulator's software video path makes absolute numbers pessimistic; compare rows with each other, and confirm on a real device.

**Follow-up experiments on the mobile findings (2026-12-01) — both planned fixes rejected, root cause found:**

- *Defer preloads until the visible video is ready* — **no effect, not shipped.** `BetterPlayerPool.acquire()` already waits for `initialized` before preloads start; logs show 90 %+ of the first-video time is *before* `initialized` (`ttff` 8.2–11.4 s of 8.8–12.1 s on weak 4G), so preloads were never competing.
- *Cap off-screen preloads at ~360p (`setTrackParameters(bitrate:)`), lift when shown* — **harmful on Android, reverted.** Swipe → playing went from ~0.3 s to **2.6–2.7 s** and data went *up* (83.8 MB, 40 connections): changing ExoPlayer's track constraints re-selects tracks and discards the preloaded buffer.
- *Lower `BufferingConfiguration.maxBufferMs` 10 s → 4 s* — **no effect** (R2 data 69.6 / 76.1 MB → 71.3 / 71.7 MB on LTE).
- **Root cause:** `better_player_android` 1.14.0 (latest) **ignores `BufferingConfiguration`**: `create()` never passes it on and the Kotlin `BetterPlayerApi.createPlayer` builds every player with ExoPlayer defaults — **50 s** buffered ahead per player (paused preloads keep filling it at 720p → ~70 MB per 90 s on LTE) and **2.5 s** buffered before playback starts (our 0.5 s is ignored → slow first video on weak networks). The `CustomDefaultLoadControl` JNI binding is only a stub, so the Dart side cannot pass one.
- **Fixed (2026-12-01):** `only_dev_app/packages/better_player_android` = upstream 1.14.0 + `createPlayerWithBuffering` (Kotlin + hand-written JNI binding); non-default `BufferingConfiguration`s now reach ExoPlayer (defaults/invalid values keep ExoPlayer's own). A/B on one emulator boot, A = ExoPlayer defaults (before), B = feed values 2 s / 10 s / 0.5 s / 1.5 s (after):

  | Network | | A: before | B: after |
  | :--- | :--- | :---: | :---: |
  | LTE | First video | 7.9 / 12.9 s | **6.5 / 11.2 s** |
  | LTE | Swipe median | 747 / 346 ms | 478 / 393 ms |
  | LTE | **Video data (R2)** | **58.5 / 75.6 MB** | **17.7 / 15.8 MB (−75 %)** |
  | Weak 4G | First video | 9.9 / 9.3 s | **9.4 / 6.1 s** |
  | Weak 4G | Swipe median (worst) | 427 / 437 ms (0.9 / 2.9 s) | 457 / 769 ms (**2.6 / 6.6 s**) |
  | Weak 4G | Video data | 12.7 / 13.5 MB | 12.4 / 14.0 MB |

  Clear data win on fast networks and a slightly faster first video; on weak networks the slowest swipes got worse in this small sample (2 runs each, high emulator variance) — a smaller forward buffer leaves less for the next video. **Watch item:** confirm on a real Android phone.

  **`minBufferMs` 2 s vs 4 s (2026-12-01, alternated on one emulator boot, medians):** weak 4G (3 runs each) — first video 11.3 vs 10.3 s, swipe median 522 vs 491 ms, slowest swipe 3.3 s (1.1 / 3.3 / 5.5) vs 2.4 s (1.0 / 2.4 / 3.1); LTE (2 runs each) — video data 17.6 vs **21.2 MB (+20 %)**, first video 6.1 vs 9.3 s, swipes ~same. The 4 s gain on weak networks is within the run-to-run noise and it costs data on fast ones → **kept 2 s**. The slow-swipe tail is most likely emulator noise; only a real-device test can settle it.

**Phase 5 takeaways (2026-12-01, 4 runs, all 18 dev lessons on HLS):** HLS is **not slower** than the fast-start MP4s despite the extra requests (master → variant playlist → init → segment): first video 1.35–1.63 s cold (median 1.40 s vs. 1.64 s on MP4), swipes ~265 ms, 12/12 preloaded, 0 rebuffers. The player starts on the 360p rung (first in the master playlist) and steps up, so each start downloads ~150 KB instead of the first MB of a 720p file — that is where HLS pays off on slow networks (LTE rows still pending). Pipeline: converting all 18 lessons took 11.7 min with sequential uploads; with 8 parallel uploads the largest lesson (3 min 720p, 284 files) takes **34 s** end to end. One of 5 measurement runs hung right after an app rebuild (the app stayed open, no output) and could not be reproduced in 4 further runs with a watchdog.

**Phase 3 takeaways (2026-12-01, 6 runs):** the Feed tab now makes **one** request (`FEED_LOAD api` 62–83 ms locally, a cached page is served in ~5 ms) instead of 1 + 10. Locally the API was never the bottleneck, so the measured gain is small; on a phone network it saves a full extra round trip and 10 requests before the first frame. First video, empty cache: 1.35–1.73 s (median 1.64 s) vs. 1.8–3.0 s after Phase 4 — some of that is `r2.dev` run-to-run variance, so treat it as "no worse, probably better". What the user *sees* changed most: the sharp poster (the video's own first frame) appears together with the feed (~250 ms after tapping the tab) instead of a blurred image with a spinner; the test only measures when playback starts, not when the poster shows. Swipes stay ~280 ms, including into the second page (`loadMore` appends without a hitch).

**Phase 4 takeaways (2026-12-01, 6 runs):** swipe → playing **655 ms → ~280 ms** (−57 %, −77 % vs. baseline) and it is now flat: every swipe in every run is 255–309 ms, because **8 of 8** swipes land on an already-prepared player (`ttff=0`). ~280 ms is essentially the page animation plus the test's 100 ms "position moved" check — the player itself is instant. The **first video** did not improve (1.8–3.0 s cold, high run-to-run variance): it cannot be preloaded, and its `ttff` (0.9–1.8 s) is the `r2.dev` first byte + initial buffer → Phase 2 (CDN edge cache) and Phase 3 (poster + `/feed` with the first URL ready).

**Phase 1 takeaways (2026-11-30):** first video **−49 %** (3.4 s → 1.8 s, empty cache); median swipe **−47 %** (1.2 s → 0.65 s); worst swipe **5.1 s / 12.4 s → ≤ 1.2 s**. A swipe still costs ~0.55 s minimum (≈300 ms page animation + the test waits for playback to advance 100 ms), and only 2 of 8 swipes hit a preloaded player → Phase 4. `r2.dev` has no edge cache (first byte 350–670 ms) → Phase 2.

**Baseline takeaways**

- The API is not the bottleneck (`FEED_LOAD api` 82–116 ms locally); **the player start of the first video (2–3 s) is**.
- The worst swipes are the files Phase 1 fixes: the 72.8 MB trailer (5.1 s) and the moov-at-end Sintel file (12.4 s once).
- Preloading rarely helps today: only 2 of 8 swipes landed on a preloaded player (`preloadForward: 1`, `prepared` mode) → Phase 4.
- Even small files (0.5–1.1 MB from mdn) take ~0.9–1.3 s → host latency and no CDN → Phases 1–2.

## 📎 References

- Feed code: `only_dev_app/lib/features/feed/` (`BetterPlayerFeed`, `BetterPlayerPool`)
- Player patches: `only_dev_app/packages/better_player/ONLY_DEV_PATCHES.md`
- Lesson video schema: `only_dev_api/src/features/courses/schemas/section.schema.ts` (`VideoSub`)
- Upload flow: `only_dev_api/src/features/storage/` (R2 presigned PUT)
