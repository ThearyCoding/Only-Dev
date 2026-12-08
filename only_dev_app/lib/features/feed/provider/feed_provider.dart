import 'dart:async';

import 'package:better_player/better_player.dart';
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/data/repositories/feed_repository.dart';
import 'package:only_dev_app/features/feed/model/feed_item.dart';
import 'package:only_dev_app/utils/configuration_better_player.dart';

class FeedState {
  final bool isLoading;
  final String? errorMessage;
  final List<FeedItem> items;
  final BetterPlayerFeedController? controller;
  final bool isPaused;

  const FeedState({
    this.isLoading = false,
    this.errorMessage,
    this.items = const [],
    this.controller,
    this.isPaused = false,
  });

  bool get hasLoaded => controller != null;

  FeedState copyWith({
    bool? isLoading,
    String? errorMessage,
    bool clearError = false,
    List<FeedItem>? items,
    BetterPlayerFeedController? controller,
    bool? isPaused,
  }) {
    return FeedState(
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      items: items ?? this.items,
      controller: controller ?? this.controller,
      isPaused: isPaused ?? this.isPaused,
    );
  }
}

/// Drives the TikTok-style lesson feed: loads lesson videos, owns the
/// [BetterPlayerFeedController] and handles play / pause when the tab is
/// shown or hidden.
class FeedNotifier extends StateNotifier<FeedState> {
  FeedNotifier({
    required FeedRepository feedRepository,
    Future<void> Function(String url)? prefetchPoster,
  })  : _feedRepository = feedRepository,
        _prefetchPoster = prefetchPoster ?? _defaultPrefetchPoster,
        super(const FeedState());

  final FeedRepository _feedRepository;
  final Future<void> Function(String url) _prefetchPoster;

  /// Items per `GET /feed` page, and how close to the end (in items) the
  /// next page is requested.
  static const int pageSize = 10;
  static const int loadMoreThreshold = 3;

  /// Posters downloaded ahead of the current index, so the next videos show
  /// their first frame instantly even before the player is ready.
  static const int posterPrefetchAhead = 4;

  /// Warms the same caches `AppImageWidget` (CachedNetworkImage) reads: the
  /// provider downloads to its disk cache and decodes into the image cache.
  static Future<void> _defaultPrefetchPoster(String url) {
    final completer = Completer<void>();
    final stream =
        CachedNetworkImageProvider(url).resolve(ImageConfiguration.empty);
    late final ImageStreamListener listener;
    listener = ImageStreamListener(
      (_, __) {
        stream.removeListener(listener);
        if (!completer.isCompleted) completer.complete();
      },
      onError: (Object error, StackTrace? stack) {
        stream.removeListener(listener);
        if (!completer.isCompleted) completer.completeError(error, stack);
      },
    );
    stream.addListener(listener);
    return completer.future;
  }

  /// Phase 4 (docs/video_fast_start_plan.md): keep the next two videos
  /// prepared and the previous one around; one extra slot so a swipe back
  /// and forth never has to wait for a free player.
  static const PlayerPoolConfiguration poolConfiguration =
      PlayerPoolConfiguration(
    poolSize: 4,
    preloadForward: 2,
    preloadBackward: 1,
    preloadMode: PlayerPreloadMode.prepared,
    playerConfiguration: PlayerConfiguration(
      autoDispose: false,
      handleLifecycle: false,
      looping: true,
      // Lessons are mostly landscape (slides / code): show the whole
      // frame over a blurred backdrop instead of cropping to 9:16.
      fit: BoxFit.contain,
      expandToFill: true,
      controlsConfiguration: PlayerControlsConfiguration(
        showControls: false,
        backgroundColor: Colors.transparent,
      ),
    ),
  );

  /// Items beyond the pool's preload window whose first bytes are written to
  /// the disk cache ahead of time (offsets from the current index).
  ///
  /// Android only: there `preCache` stops at [CacheConfiguration.preCacheSize]
  /// (2 MB), while on iOS it downloads the whole file (up to 50 MB of the
  /// user's data for a video they may never reach).
  static const List<int> preCacheOffsets = [3];

  bool _isVisible = false;
  String? _nextCursor;
  bool _isLoadingMore = false;

  /// How many times the feed has wrapped around to the first page.
  int _round = 0;
  final Set<String> _prefetchedPosters = {};
  final Set<String> _preCachedUrls = {};
  Timer? _preCacheTimer;
  StreamSubscription<PlayerFeedItemMetrics>? _metricsSubscription;
  int _lastIndex = 0;

  /// Called by the bottom navbar whenever the selected tab changes.
  Future<void> setVisible(bool visible) async {
    _isVisible = visible;
    if (visible) {
      if (!state.hasLoaded && !state.isLoading) {
        await load();
      } else if (!state.isPaused) {
        await state.controller?.play();
      }
    } else {
      await state.controller?.pause();
    }
  }

  Future<void> load() async {
    state = state.copyWith(isLoading: true, clearError: true);
    final loadWatch = Stopwatch()..start();
    try {
      // Phase 3: one request before the first frame (was 1 + N calls).
      final page = await _feedRepository.getFeed(limit: pageSize);
      final feed = page.items;
      _nextCursor = page.nextCursor;
      _round = 0;
      _prefetchPosters(feed, from: 0);

      final controller = BetterPlayerFeedController(
        dataSources: feed.map(_dataSourceFor).toList(),
        idGetter: (index) => feed[index].id,
        autoPlay: _isVisible,
        poolConfiguration: poolConfiguration,
      );
      controller.addListener(_onControllerChanged);
      // Phase 0 (docs/video_fast_start_plan.md): log start-up metrics.
      debugPrint('FEED_LOAD api=${loadWatch.elapsedMilliseconds}ms '
          'items=${feed.length}');
      _metricsSubscription = controller.metricsStream.listen(_logMetrics);

      state = state.copyWith(
        isLoading: false,
        items: feed,
        controller: controller,
        isPaused: false,
      );
      _schedulePreCache(controller);
      // Tiny first page: fetch more right away so swiping never hits the end.
      if (feed.isNotEmpty && feed.length <= loadMoreThreshold) {
        unawaited(loadMore());
      }
    } catch (e) {
      debugPrint('FeedNotifier.load failed: $e');
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Could not load the feed. Pull to retry.',
      );
    }
  }

  Future<void> refresh() async {
    final old = state.controller;
    old?.removeListener(_onControllerChanged);
    await _metricsSubscription?.cancel();
    _metricsSubscription = null;
    _preCacheTimer?.cancel();
    _preCachedUrls.clear();
    _prefetchedPosters.clear();
    _nextCursor = null;
    _isLoadingMore = false;
    _lastIndex = 0;
    state = const FeedState();
    old?.dispose();
    await load();
  }

  Future<void> togglePlay() async {
    final controller = state.controller;
    if (controller == null) return;
    if (state.isPaused) {
      await controller.play();
      state = state.copyWith(isPaused: false);
    } else {
      await controller.pause();
      state = state.copyWith(isPaused: true);
    }
  }

  /// Pause before leaving the feed (e.g. opening a course page).
  Future<void> pause() async {
    await state.controller?.pause();
    state = state.copyWith(isPaused: true);
  }

  void _onControllerChanged() {
    final controller = state.controller;
    if (controller == null) return;
    // A new video starts playing on swipe, so clear the paused indicator.
    if (controller.currentIndex != _lastIndex) {
      _lastIndex = controller.currentIndex;
      if (state.isPaused) state = state.copyWith(isPaused: false);
      if (!_isVisible) controller.pause();
      _schedulePreCache(controller);
      _prefetchPosters(state.items, from: controller.currentIndex + 1);
      if (controller.currentIndex >= state.items.length - loadMoreThreshold) {
        unawaited(loadMore());
      }
    }
  }

  /// Appends the next page without touching the playing video. When the
  /// server has no more pages the feed starts over, so it never ends.
  Future<void> loadMore() async {
    final controller = state.controller;
    if (controller == null || _isLoadingMore || state.items.isEmpty) return;
    _isLoadingMore = true;
    try {
      final wrapping = _nextCursor == null;
      final page = await _feedRepository.getFeed(
        cursor: _nextCursor,
        limit: pageSize,
      );
      // Disposed or refreshed while the request was in flight.
      if (!mounted || state.controller != controller) return;
      if (wrapping) _round++;
      final existing = state.items.map((i) => i.id).toSet();
      final added = <FeedItem>[];
      for (final item in page.items) {
        final unique = _round == 0 ? item : item.repeated(_round);
        if (existing.add(unique.id)) added.add(unique);
      }
      _nextCursor = page.nextCursor;
      if (added.isEmpty) return;
      // Items first: the feed reads them by index as soon as the controller
      // announces the new entries.
      state = state.copyWith(items: [...state.items, ...added]);
      controller.addAll(
        added.map(_dataSourceFor).toList(),
        ids: added.map((i) => i.id).toList(),
      );
      _prefetchPosters(state.items, from: controller.currentIndex + 1);
    } catch (e) {
      // Keep the cursor; the next swipe near the end retries.
      debugPrint('FeedNotifier.loadMore failed: $e');
    } finally {
      _isLoadingMore = false;
    }
  }

  void _prefetchPosters(List<FeedItem> items, {required int from}) {
    final end = (from + posterPrefetchAhead).clamp(0, items.length);
    for (var i = from.clamp(0, items.length); i < end; i++) {
      final url = items[i].posterUrl;
      if (url.isEmpty || !_prefetchedPosters.add(url)) continue;
      unawaited(_prefetchPoster(url).catchError((Object e) {
        _prefetchedPosters.remove(url);
        debugPrint('FeedNotifier: poster prefetch failed for $url: $e');
      }));
    }
  }

  /// Pre-caches once the user has settled on a video and it is playing, so
  /// the download never competes with the video they are watching.
  void _schedulePreCache(BetterPlayerFeedController controller) {
    if (defaultTargetPlatform != TargetPlatform.android) return;
    _preCacheTimer?.cancel();
    final index = controller.currentIndex;
    _preCacheTimer = Timer(const Duration(milliseconds: 1500), () {
      if (controller.currentIndex == index) _preCacheAhead(controller);
    });
  }

  /// Writes the first [CacheConfiguration.preCacheSize] bytes of upcoming
  /// videos to disk so they start from cache once the pool reaches them.
  void _preCacheAhead(BetterPlayerFeedController controller) {
    final player = controller.activeController;
    // Don't compete with the current video for bandwidth before it plays.
    if (player == null || !(player.isPlaying() ?? false)) return;
    final items = state.items;
    for (final offset in preCacheOffsets) {
      final i = controller.currentIndex + offset;
      if (i >= items.length) continue;
      final url = items[i].lecture.videoUrl;
      // HLS is streamed segment by segment; preCache only handles files.
      if (isHlsUrl(url) || !_preCachedUrls.add(url)) continue;
      unawaited(
          player.preCache(_dataSourceFor(items[i])).catchError((Object e) {
        _preCachedUrls.remove(url);
        debugPrint('FeedNotifier: preCache failed for $url: $e');
      }));
    }
  }

  /// Emitted by the feed when the user leaves an item (or it errors).
  /// `ttff` is measured from the swipe/index change to the first frame.
  void _logMetrics(PlayerFeedItemMetrics m) {
    debugPrint('FEED_METRICS #${m.index} '
        'ttff=${m.timeToFirstFrame?.inMilliseconds ?? -1}ms '
        'preloaded=${m.wasPreloaded} '
        'rebuffers=${m.rebufferCount} '
        'rebufferMs=${m.rebufferDuration.inMilliseconds}'
        '${m.errorMessage != null ? ' error=${m.errorMessage}' : ''}');
  }

  /// `.m3u8` playlists (Phase 5 HLS) vs. progressive MP4 files.
  static bool isHlsUrl(String url) => isHlsVideoUrl(url);

  PlayerDataSource _dataSourceFor(FeedItem item) {
    final url = item.lecture.videoUrl;
    final hls = isHlsUrl(url);
    return PlayerDataSource(
      DataSourceType.network,
      url,
      videoFormat: hls ? VideoFormat.hls : null,
      // Start as soon as ~0.5 s is buffered (Android/ExoPlayer; iOS
      // AVPlayer manages its own buffer).
      bufferingConfiguration: const BufferingConfiguration(
        minBufferMs: 2000,
        maxBufferMs: 10000,
        bufferForPlaybackMs: 500,
        bufferForPlaybackAfterRebufferMs: 1500,
      ),
      // The disk cache is for single files; HLS segments use the player's
      // own HTTP cache.
      cacheConfiguration: CacheConfiguration(
        useCache: !hls,
        key: item.lecture.videoUrl,
        maxCacheSize: 300 * 1024 * 1024,
        maxCacheFileSize: 60 * 1024 * 1024,
        // ≈ first 5–10 s of a 720p fast-start file.
        preCacheSize: 2 * 1024 * 1024,
      ),
    );
  }

  @override
  void dispose() {
    _preCacheTimer?.cancel();
    _metricsSubscription?.cancel();
    state.controller?.removeListener(_onControllerChanged);
    state.controller?.dispose();
    super.dispose();
  }
}

final feedNotifierProvider =
    StateNotifierProvider.autoDispose<FeedNotifier, FeedState>((ref) {
  return FeedNotifier(feedRepository: ref.watch(feedRepositoryProvider));
});
