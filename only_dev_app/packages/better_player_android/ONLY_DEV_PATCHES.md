# Only Dev patches on top of upstream better_player_android

Base: upstream `better_player_android` **1.14.0** (pub.dev, latest as of
2026-12-01). Used by `../better_player` through a path dependency.
`example/` and `assets/` dropped, `resolution: workspace` removed.

When upgrading, check whether upstream now applies `BufferingConfiguration`
itself (then drop this fork and go back to the pub.dev package); otherwise
re-apply:

| Area | Files | What |
|---|---|---|
| Apply `BufferingConfiguration` | `android/src/main/kotlin/pl/hasoft/better_player/BetterPlayerApi.kt` (`createPlayerWithBuffering`), `lib/src/better_player_android_jni.g.dart` (hand-written binding for it, same pattern as the generated ones), `lib/better_player_android.dart` (`create()`, `createJniPlayerWithBuffering`, `usesCustomBuffering`), tests in `test/better_player_android_test.dart` | Upstream `create()` ignored `bufferingConfiguration` and `createPlayer` always used ExoPlayer defaults (50 s buffered ahead, 2.5 s before playback). Now non-default values are passed to `CustomDefaultLoadControl`. Default or invalid configurations keep ExoPlayer's defaults: the platform-interface defaults are not ExoPlayer's (`maxBufferMs` ≈ 109 min would buffer whole videos) and inconsistent values make `DefaultLoadControl` throw. |

Why: the TikTok-style feed sets 2 s / 10 s / 0.5 s / 1.5 s. Measured on LTE
(docs/video_fast_start_plan.md, A/B on one emulator boot): video data
58–76 MB → 16–18 MB per 90 s session, first video slightly faster.
