# TikTok-style Feed & fast video start: work summary

Summary of one working session (2026-11-28 → 2026-12-01). The details of
every phase are in [`video_fast_start_plan.md`](video_fast_start_plan.md).

## Results

iOS simulator (iPhone 16 Pro), Wi-Fi, empty cache:

| | Before | Now |
| :--- | ---: | ---: |
| Tap Feed → first video playing | 3.4 s | **~1.4 s** |
| Swipe → next video playing | 1.2 s (worst 12.4 s) | **~0.27 s** (worst < 0.5 s) |
| Swipes landing on a preloaded player | 2 of 8 | **every swipe** |
| Requests before the first frame | 1 + 10 | **1** |
| Rebuffers | 0 | 0 |

Android emulator, LTE-shaped network: video data per 90 s session **~70 MB → ~17 MB**, swipes ~0.3–0.5 s, every swipe preloaded. First-video cold start on the emulator is still **6.5–11.2 s** (uncached `r2.dev` + software GPU, pending CDN switch and real-device check).

Load test: 150 extra videos uploaded through the API and converted to HLS automatically, **0 failures**. The feed now serves 168 HLS videos.

## What was done

### App foundation

- `packages/better_player` merged to upstream **1.39.0**, keeping the Only Dev patches (double-tap seek, long-press 2x, scrub preview, dark overflow sheet), plus a new feed `overlayBuilder`. Documented in `ONLY_DEV_PATCHES.md`.
- **Flutter 3.50.1 via FVM**, Gradle 9.5 / AGP 9.3.1 / Kotlin 2.4.20 / JDK 21; iconly replaced by CupertinoIcons; CocoaPods SPM disabled for Firebase.
- **Feed tab** in the middle of the navbar (`lib/features/feed/`): full-screen vertical lesson videos with an overlay, tap-to-pause and course links.
- Fixes: white splash screen (FCM init after `runApp`), fullscreen overflow, "controller used after disposed" crash, test and integration-test errors.

### Video fast-start plan (`docs/video_fast_start_plan.md`)

| Phase | Done |
| :--- | :--- |
| 0. Baseline | `integration_test/feed_start_time_test.dart` + in-app `FEED_LOAD` / `FEED_METRICS` logs |
| 1. Fast-start videos | `npm run videos:reencode`: seed videos re-encoded to ≤720p H.264, moov-first, posters, uploaded to R2 |
| 2. CDN | Cloudflare custom domain `media.onlydev.dpdns.org` + cache rule (every file type `HIT`, ~2× faster first byte than `r2.dev`); `npm run media:rewrite-host`. **URL switch not applied yet** (see Pending). |
| 3. Feed endpoint | `GET /api/v1/feed?cursor=&limit=` (one request, Redis-cached), endless paging with `addAll`, sharp poster shown instantly, next posters prefetched |
| 4. Preload | Pool patch (recycle slots outside the preload window), 4 players / 2 ahead / 1 behind |
| 5. HLS pipeline | New uploads converted automatically to 360/540/720p fMP4 HLS (BullMQ worker in uat/prod, inline locally), `Dockerfile.worker`, Jenkins builds the worker image, `videos:backfill-hls`, `videos:cleanup-hls`, re-process endpoint, feed shows new uploads only when ready |
| 6. Re-measure | iOS Wi-Fi and Android LTE / weak-4G numbers recorded |

### Android buffering fix

- Found that `better_player_android` 1.14.0 (latest) **ignores `BufferingConfiguration`**, so every player buffered 50 s ahead and waited 2.5 s before starting.
- Forked it to `packages/better_player_android` (Kotlin + hand-written JNI binding) so the feed's values are applied. Result: −75 % data on LTE.

### Smaller fixes

- Jenkins backend lint now passes.
- Watch positions are saved per lesson, so they survive the MP4 → HLS switch.
- Old HLS versions are deleted after a 24 h grace period.

### Tools

| Command / file | Purpose |
| :--- | :--- |
| `npm run videos:reencode` | Re-encode seed videos to fast-start MP4 on R2 |
| `npm run videos:backfill-hls` | Convert existing lessons to HLS |
| `npm run videos:cleanup-hls` | Delete HLS versions replaced by a re-process |
| `npm run media:rewrite-host` | Move stored media URLs to a new host (dry run by default) |
| `npm run videos:load-test` | Upload 100–200 Pixabay test videos through the API (`--cleanup` removes them) |
| `npm run worker:dev` / `worker:prod` | BullMQ HLS worker |
| `integration_test/tools/net_shaper.mjs` | Bandwidth/latency-shaping proxy for Android measurements |

### Approaches tested and rejected

These were measured and not shipped; the reasons are in the plan.

- **Deferring preloads until the visible video is ready:** no effect.
- **Capping preloaded videos at 360p:** made swipes 10× slower on Android.
- **Smaller buffer before the fork:** no effect.
- **`minBufferMs` 4 s:** no clear gain, +20 % data.

## Pending / not completed

| # | Item | Needs |
| :--- | :--- | :--- |
| 1 | **Phase 2 URL switch.** The office DNS blocks `*.dpdns.org`, and free domains are often filtered on company, school and ISP networks. Recommended: a real domain (~$10/year) on Cloudflare, then `npm run media:rewrite-host -- --apply` and set `R2_PUBLIC_URL` / `SEED_VIDEO_BASE_URL`. | Your decision / domain |
| 2 | **Deploy uat / prod:** API + media worker (`Dockerfile.worker`, ffmpeg) + Redis ≥ 6.2 + MongoDB, then `videos:backfill-hls` and `videos:reencode` per environment. Free option: Oracle Cloud Always Free ARM VM. | Server |
| 3 | **Final Phase 6 measurement** after the CDN switch (iOS + Android). | Item 1 |
| 4 | **iOS LTE measurement** (Network Link Conditioner). | Admin rights |
| 5 | **Real Android phone check** of the weak-network slowest-swipe watch item (emulator results were noisy). | A device |
| 6 | **Android `dev` flavor:** `google-services.json` has no `com.onlydev.app.dev` client; Android builds use `--flavor prod`. | Firebase console |
| 7 | **Instructor upload UI** with "Processing…" state (`GET /api/v1/lessons/:id/video/status` is ready). The app has no upload screen yet. | Product decision |
| 8 | **~146 Flutter 3.50 deprecation infos** (`material.dart` → `material_ui`). | Time |
| 9 | **Jenkins agents** need Flutter 3.50.1 and JDK 21. | CI admin |
| 10 | **Load-test data** (150 videos, ~1.3 GB on R2) is still in dev. Remove with `npm run videos:load-test -- --cleanup`. | When done testing |

## Commits

`c8476e6` better_player 1.39.0 + Feed tab + Flutter 3.50.1 ·
`a2191c4` plan · `23f2cda` Phase 0 · `ba96c01` `505c529` Phase 1 ·
`304b172` Phase 4 · `8ff3972` Phase 3 · `b37d85b` Phase 5 ·
`0975a26` lint / watch positions / HLS cleanup ·
`fa249f4` `27f2f66` mobile measurements and root cause ·
`563862a` Android plugin fork · `80307d2` buffer A/B ·
`29bc370` rewrite-host · `290f8ff` `dbc7ac9` load test.
