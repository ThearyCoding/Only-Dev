# Only Dev patches on top of upstream better_player

Base: upstream `better_player` **1.39.0** (pub.dev), platform packages
come from pub.dev except `better_player_android` and `better_player_ios` (patched local copies, see below).
Requires Flutter >= 3.47 (the app pins 3.50.1 via FVM, see `../../.fvmrc`).

When merging a newer upstream release, re-apply these:

| Area | Files | What |
|---|---|---|
| Double-tap seek | `lib/src/controls/better_player_double_tap_seek.dart` (new), `player_cupertino_controls.dart` | Double-tap left/right half seeks back/forward with an accumulating overlay; extra taps on the same side keep adding time. |
| Long-press 2x speed | `player_cupertino_controls.dart` | Hold to play at 2x with a "2x >>" badge; restores the previous speed on release. |
| Scrub preview | `lib/src/controls/better_player_progress_preview.dart` (new), `player_cupertino_progress_bar.dart`, `player_material_progress_bar.dart` | Dragging the progress bar shows a time bubble and seeks once on release instead of on every drag update. |
| Dark overflow sheet | `lib/src/controls/player_overflow_theme_colors.dart` (new), `better_player_controls_state.dart`, `player_overflow_menu.dart`, `player_selection_list_item_widget.dart` | Default white/black overflow sheet colors switch to dark colors when the app is in dark mode. |
| Feed overlay | `lib/src/list/player_feed_configuration.dart`, `lib/src/list/better_player_feed.dart` | `PlayerFeedConfiguration.overlayBuilder` draws custom UI on top of each feed item (used by the app's TikTok-style Feed tab). |
| Pool preload recycling | `lib/src/list/better_player_pool.dart` (`_preloadItem`, `_findSlotOutsidePreloadWindow`), test in `test/list/better_player_pool_test.dart` | When no slot is free, a preload recycles the slot furthest outside the preload window instead of being skipped. Upstream never preloaded once the pool was full, so only ~2 of 8 feed swipes hit a prepared player. |

Pubspec: `resolution: workspace` removed; `example/` and `skills/` dropped.

iOS platform package: `better_player_ios` comes from the patched copy in `../better_player_ios` (path dependency) so audio keeps playing in the background; see `../better_player_ios/ONLY_DEV_PATCHES.md`.

Android platform package: `better_player_android` comes from the patched copy in `../better_player_android` (path dependency) because upstream ignores `BufferingConfiguration`; see `../better_player_android/ONLY_DEV_PATCHES.md`.

Fixes that the old 0.0.84 fork carried and that upstream now ships itself
(no need to re-apply): progress bar NaN clamping, iterating a copy of event
listeners, aspect-ratio fallback, iOS player view reuse / aspect gravity /
rotation-only video composition.
