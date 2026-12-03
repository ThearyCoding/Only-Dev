# Only Dev patches on top of upstream better_player_ios

Base: upstream `better_player_ios` **1.16.0** (pub.dev). Used by
`../better_player` through a path dependency. `example/`, `assets/` and
`tool/` dropped, `resolution: workspace` and `screenshots:` removed.

When upgrading, check whether upstream now keeps audio playing in the
background itself (then drop this fork and go back to the pub.dev package);
otherwise re-apply:

| Area | Files | What |
|---|---|---|
| Background audio | `ios/better_player_ios/Sources/better_player_ios/BetterPlayer.swift` (`detachedForBackground`, `handleAppDidEnterBackground`, `handleAppWillEnterForeground`, observers in the item-observer setup) | iOS pauses an `AVPlayer` that is attached to an `AVPlayerLayer` when the app goes to the background. While the notification / Now Playing controls are on (`showNotification`) and this is the active notification player (and PiP is not active), the player is detached from its views on `didEnterBackground` and reattached on `willEnterForeground`. |

Also required in the app: `UIBackgroundModes` = `audio` in
`ios/Runner/Info.plist`.

Why: lesson "listen in the background / Listen only" mode
(`lib/features/courses/provider/course_content_notifier.dart`).
