import 'package:better_player/better_player.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

PlayerConfiguration configurationBetterPlayer(
  int startPosition, {
  bool fullScreenByDefault = false,
  bool allowedScreenSleep = false,
  bool showControls = true,
  bool handleLifecycle = true,
  Widget? overlay,
}) {
  return PlayerConfiguration(
    autoPlay: true,
    looping: false,
    handleLifecycle: handleLifecycle,
    overlay: overlay,

    fullScreenByDefault: fullScreenByDefault,
    allowedScreenSleep: allowedScreenSleep,
    aspectRatio: 16 / 9,
    fit: BoxFit.contain,
    autoDetectFullscreenDeviceOrientation: true,
    autoDetectFullscreenAspectRatio: true,
    fullScreenAspectRatio: 9 / 16,
    
    deviceOrientationsOnFullScreen: const [DeviceOrientation.portraitUp],
    deviceOrientationsAfterFullScreen: const [DeviceOrientation.portraitUp],
    startAt: Duration(milliseconds: startPosition),
    controlsConfiguration: PlayerControlsConfiguration(
      enableProgressText: true,
      progressBarPlayedColor: Colors.red,
      enableAudioTracks: false,
      enableQualities: false,
      showControls: showControls,
      enableSubtitles: false,
      controlBarColor: Colors.black.withValues(alpha: 0.5),
      progressBarHandleColor: Colors.red,
      
    ),
  );
}

PlayerPlaylistConfiguration createPlayList(
    {required bool loopVideos, required int nextVideoDelay}) {
  return PlayerPlaylistConfiguration(
      nextVideoDelay: Duration(seconds: nextVideoDelay),
      loopVideos: loopVideos);
}

CacheConfiguration cacheConfiguration(String videoUrl,
    {int maxCacheSize = 50 * 1024 * 1024}) {
  return CacheConfiguration(
      useCache: false,
      maxCacheSize: maxCacheSize,
      key: videoUrl.toString(),
      maxCacheFileSize: 50 * 1024 * 1024,
      preCacheSize: 10 * 1024 * 1024);
}
