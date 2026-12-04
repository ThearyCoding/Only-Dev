import 'dart:async';
import 'dart:ui' as ui;

import 'package:better_player/better_player.dart';
import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/features/feed/model/feed_item.dart';
import 'package:only_dev_app/features/feed/provider/feed_provider.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';

/// Full-screen, vertically swiping lesson feed (TikTok style).
class FeedScreen extends ConsumerWidget {
  const FeedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(feedNotifierProvider);
    final notifier = ref.read(feedNotifierProvider.notifier);
    final controller = state.controller;

    Widget body;
    if (state.isLoading && controller == null) {
      body = const Center(
        child: CupertinoActivityIndicator(color: Colors.white, radius: 14),
      );
    } else if (state.errorMessage != null || controller == null) {
      body = _FeedMessage(
        icon: CupertinoIcons.wifi_exclamationmark,
        message: state.errorMessage ?? 'Open this tab to load the feed.',
        onRetry: notifier.refresh,
      );
    } else if (state.items.isEmpty) {
      body = _FeedMessage(
        icon: CupertinoIcons.video_camera,
        message: 'No lesson videos yet.',
        onRetry: notifier.refresh,
      );
    } else {
      body = BetterPlayerFeed(
        controller: controller,
        configuration: PlayerFeedConfiguration(
          placeholderBuilder: (context, index, _) =>
              _FeedPlaceholder(item: state.items[index]),
          overlayBuilder: (context, index, _) => _FeedItemOverlay(
            item: state.items[index],
            index: index,
            controller: controller,
          ),
        ),
      );
    }

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: ColoredBox(
        color: Colors.black,
        child: Stack(
          fit: StackFit.expand,
          children: [
            body,
            const _FeedHeader(),
          ],
        ),
      ),
    );
  }
}

class _FeedHeader extends StatelessWidget {
  const _FeedHeader();

  @override
  Widget build(BuildContext context) {
    return Positioned(
      top: 0,
      left: 0,
      right: 0,
      child: IgnorePointer(
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              'For You',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: Colors.white,
                fontSize: 17,
                fontWeight: FontWeight.w700,
                shadows: [
                  Shadow(
                    color: Colors.black.withValues(alpha: 0.5),
                    blurRadius: 6,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Shown until the player renders its first frame: the lesson poster (the
/// video's own first frame) sharp and framed exactly like the video, over a
/// blurred copy, so the switch to playback is seamless. The spinner only
/// appears if loading takes noticeably long.
class _FeedPlaceholder extends StatelessWidget {
  const _FeedPlaceholder({required this.item});

  final FeedItem item;

  /// Below this the user just sees the poster turn into the video.
  static const Duration _spinnerDelay = Duration(milliseconds: 800);

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        ImageFiltered(
          imageFilter: ui.ImageFilter.blur(sigmaX: 28, sigmaY: 28),
          child: AppImageWidget(
            imageUrl: item.posterUrl,
            fit: BoxFit.cover,
            blurHash: item.blurHash,
            backgroundColor: Colors.black,
          ),
        ),
        const ColoredBox(color: Color(0x59000000)),
        // Same fit as the player (BoxFit.contain).
        AppImageWidget(
          imageUrl: item.posterUrl,
          fit: BoxFit.contain,
          backgroundColor: Colors.transparent,
          placeholder: (_, __) => const SizedBox.shrink(),
          errorWidget: (_, __, ___) => const SizedBox.shrink(),
        ),
        Center(
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: 1),
            duration: _spinnerDelay,
            builder: (context, t, child) =>
                t < 1 ? const SizedBox.shrink() : child!,
            child: const CupertinoActivityIndicator(
              color: Colors.white,
              radius: 14,
            ),
          ),
        ),
      ],
    );
  }
}

/// Captions, action buttons, progress line and tap-to-pause on top of a video.
class _FeedItemOverlay extends ConsumerWidget {
  const _FeedItemOverlay({
    required this.item,
    required this.index,
    required this.controller,
  });

  final FeedItem item;
  final int index;
  final BetterPlayerFeedController controller;

  void _openCourse(BuildContext context, WidgetRef ref) {
    ref.read(feedNotifierProvider.notifier).pause();
    final course = item.course;
    if (course.isRegistered || course.isEnrolled) {
      context.push(RoutesPath.topicScreen, extra: {
        'courseId': course.id,
        'categoryId': course.categoryId,
        'title': course.title,
      });
    } else {
      context.push(RoutesPath.detailCourseScreen, extra: {
        'courseId': course.id,
        'categoryId': course.categoryId,
      });
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isPaused = ref.watch(feedNotifierProvider.select((s) => s.isPaused));
    final isActive = controller.currentIndex == index;
    // Keep captions above the floating glass navbar.
    final bottomInset = MediaQuery.paddingOf(context).bottom + 92;
    final instructor = item.course.instructor;

    return Stack(
      fit: StackFit.expand,
      children: [
        // Tap anywhere to play / pause.
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            HapticFeedback.selectionClick();
            ref.read(feedNotifierProvider.notifier).togglePlay();
          },
          child: const SizedBox.expand(),
        ),

        // Bottom gradient for caption legibility.
        const IgnorePointer(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                stops: [0.55, 1],
                colors: [Colors.transparent, Color(0xB3000000)],
              ),
            ),
          ),
        ),

        // Center play icon while paused.
        IgnorePointer(
          child: Center(
            child: AnimatedOpacity(
              opacity: isActive && isPaused ? 1 : 0,
              duration: const Duration(milliseconds: 150),
              child: AnimatedScale(
                scale: isActive && isPaused ? 1 : 1.4,
                duration: const Duration(milliseconds: 150),
                child: Icon(
                  CupertinoIcons.play_fill,
                  size: 64,
                  color: Colors.white.withValues(alpha: 0.85),
                ),
              ),
            ),
          ),
        ),

        // Right action rail.
        Positioned(
          right: 10,
          bottom: bottomInset + 8,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              GestureDetector(
                onTap: () => _openCourse(context, ref),
                child: Container(
                  padding: const EdgeInsets.all(2),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                  child: AppCircleAvatar(
                    imageUrl: instructor?.photoURL,
                    name: instructor?.fullName ?? item.course.title,
                    radius: 22,
                  ),
                ),
              ),
              const SizedBox(height: 22),
              _RailButton(
                icon: CupertinoIcons.eye_fill,
                label: _compactCount(item.lecture.views),
              ),
              const SizedBox(height: 18),
              _RailButton(
                icon: CupertinoIcons.book_fill,
                label: 'Course',
                onTap: () => _openCourse(context, ref),
              ),
            ],
          ),
        ),

        // Captions.
        Positioned(
          left: 14,
          right: 84,
          bottom: bottomInset,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (instructor != null)
                Text(
                  '@${instructor.fullName}',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              const SizedBox(height: 6),
              Text(
                item.lecture.title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 8),
              GestureDetector(
                onTap: () => _openCourse(context, ref),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.18),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(CupertinoIcons.play_rectangle_fill,
                          size: 14, color: Colors.white),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          '${item.course.title} · ${item.sectionTitle}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),

        // Thin playback progress line.
        Positioned(
          left: 0,
          right: 0,
          bottom: bottomInset - 14,
          child: _FeedProgressLine(controller: controller, index: index),
        ),
      ],
    );
  }
}

String _compactCount(num value) {
  if (value >= 1000000) return '${(value / 1000000).toStringAsFixed(1)}M';
  if (value >= 1000) return '${(value / 1000).toStringAsFixed(1)}K';
  return value.toInt().toString();
}

class _RailButton extends StatelessWidget {
  const _RailButton({required this.icon, required this.label, this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    const shadow = [Shadow(color: Color(0x80000000), blurRadius: 6)];
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          Icon(icon, color: Colors.white, size: 30, shadows: shadow),
          const SizedBox(height: 4),
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w600,
              shadows: shadow,
            ),
          ),
        ],
      ),
    );
  }
}

/// Shared ticker for progress lines; no per-widget state needed.
final Stream<int> _progressTicks = Stream<int>.periodic(
  const Duration(milliseconds: 250),
  (i) => i,
).asBroadcastStream();

class _FeedProgressLine extends StatelessWidget {
  const _FeedProgressLine({required this.controller, required this.index});

  final BetterPlayerFeedController controller;
  final int index;

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: ValueListenableBuilder<PlayerPoolLease?>(
        valueListenable: controller.leaseNotifier(index),
        builder: (context, lease, _) {
          return StreamBuilder<int>(
            stream: _progressTicks,
            builder: (context, _) {
              final value = lease?.controller.videoPlayerValue;
              final total = value?.duration?.inMilliseconds ?? 0;
              final progress = total > 0
                  ? (value!.position.inMilliseconds / total).clamp(0.0, 1.0)
                  : 0.0;
              return LinearProgressIndicator(
                value: progress,
                minHeight: 2,
                backgroundColor: Colors.white.withValues(alpha: 0.2),
                valueColor: const AlwaysStoppedAnimation(Colors.white),
              );
            },
          );
        },
      ),
    );
  }
}

class _FeedMessage extends StatelessWidget {
  const _FeedMessage({
    required this.icon,
    required this.message,
    required this.onRetry,
  });

  final IconData icon;
  final String message;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white54, size: 48),
          const SizedBox(height: 12),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.white70, fontSize: 14),
          ),
          const SizedBox(height: 16),
          CupertinoButton(
            color: Colors.white.withValues(alpha: 0.15),
            onPressed: () => unawaited(onRetry()),
            child: const Text('Retry', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}
