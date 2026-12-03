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
| Background audio | `android/src/main/kotlin/pl/hasoft/better_player/BetterPlayerPlaybackService.kt` (new), `BetterPlayer.kt` (`appContext`, `setNotificationListener` in `setupPlayerNotification`, `setWakeMode` there and in `disposeRemoteNotifications`), `android/src/main/AndroidManifest.xml` | Upstream only posts the media notification, so in the background Android can freeze/kill the app and the audio stops; with the screen off the CPU/Wi-Fi can sleep. While the notification is "ongoing" (playing) it is now held by a `mediaPlayback` foreground service; on pause the service leaves the foreground but keeps the notification; it stops when the notification is removed or the app is swiped away. `WAKE_MODE_NETWORK` keeps CPU + Wi-Fi awake while the notification is set up. Manifest adds `WAKE_LOCK`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK` and the service. Only players with `showNotification: true` are affected (lesson player; the feed is not). |
