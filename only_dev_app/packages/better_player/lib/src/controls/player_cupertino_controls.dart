import 'dart:async';
import 'dart:math' as math;

import 'package:better_player/src/configuration/player_controls_configuration.dart';
import 'package:better_player/src/controls/better_player_controls_state.dart';
import 'package:better_player/src/controls/better_player_double_tap_seek.dart';
import 'package:better_player/src/controls/better_player_multiple_gesture_detector.dart';
import 'package:better_player/src/controls/player_cupertino_bottom_bar.dart';
import 'package:better_player/src/controls/player_cupertino_error_widget.dart';
import 'package:better_player/src/controls/player_cupertino_hit_area.dart';
import 'package:better_player/src/controls/player_cupertino_loading_widget.dart';
import 'package:better_player/src/controls/player_cupertino_localizations_delegate.dart';
import 'package:better_player/src/controls/player_cupertino_middle_row.dart';
import 'package:better_player/src/controls/player_cupertino_next_video_widget.dart';
import 'package:better_player/src/controls/player_cupertino_top_bar.dart';
import 'package:better_player/src/controls/player_material_localizations_delegate.dart';
import 'package:better_player/src/controls/player_video_area_semantics.dart';
import 'package:better_player/src/core/better_player_controller.dart';
import 'package:better_player_platform_interface/better_player_platform_interface.dart';
import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

class PlayerCupertinoControls extends StatefulWidget {
  const PlayerCupertinoControls({
    required this.onControlsVisibilityChanged,
    required this.controlsConfiguration,
    super.key,
  });

  ///Callback used to send information if player bar is hidden or not
  final void Function(bool visbility) onControlsVisibilityChanged;

  ///Controls config
  final PlayerControlsConfiguration controlsConfiguration;

  @override
  State<StatefulWidget> createState() {
    return _PlayerCupertinoControlsState();
  }
}

class _PlayerCupertinoControlsState
    extends BetterPlayerControlsState<PlayerCupertinoControls> {
  final marginSize = 5.0;
  VideoPlayerValue? _latestValue;
  double? _latestVolume;
  Timer? _hideTimer;
  Timer? _expandCollapseTimer;
  Timer? _initTimer;
  bool _wasLoading = false;
  bool _isSpeedIncreased = false;
  double _previousSpeed = 1.0;

  Timer? _doubleTapTimer;
  bool _showDoubleTapSeek = false;
  bool _doubleTapIsLeft = false;
  int _doubleTapSeconds = 0;
  int _doubleTapTriggerId = 0;
  Offset? _doubleTapLocalPosition;
  Duration? _doubleTapBasePosition;
  bool _consumedTapInSeekMode = false;

  BetterPlayerController? _betterPlayerController;
  StreamSubscription<bool>? _controlsVisibilityStreamSubscription;
  bool? _lastNotifiedVisibility;

  PlayerControlsConfiguration get _controlsConfiguration =>
      widget.controlsConfiguration;

  @override
  VideoPlayerValue? get latestValue => _latestValue;

  @override
  BetterPlayerController? get betterPlayerController => _betterPlayerController;

  @override
  PlayerControlsConfiguration get betterPlayerControlsConfiguration =>
      _controlsConfiguration;

  @override
  Widget build(BuildContext context) {
    final translations = BetterPlayerController.of(context).translations;
    return Localizations.override(
      context: context,
      delegates: [
        PlayerMaterialLocalizationsDelegate(translations),
        PlayerCupertinoLocalizationsDelegate(translations),
      ],
      child: Directionality(
        textDirection: TextDirection.ltr,
        child: Builder(
          builder: (context) {
            _betterPlayerController = BetterPlayerController.of(context);

            if (_latestValue?.hasError == true) {
              return PlayerVideoAreaSemantics(
                semanticsIdentifier: 'better_player_cupertino_video_area',
                child: ColoredBox(
                  color: Colors.black,
                  child: PlayerCupertinoErrorWidget(
                    controlsConfiguration: _controlsConfiguration,
                  ),
                ),
              );
            }

            final iconColor = _controlsConfiguration.iconsColor;
            final orientation = MediaQuery.of(context).orientation;
            final barHeight = orientation == Orientation.portrait
                ? _controlsConfiguration.controlBarHeight
                : _controlsConfiguration.controlBarHeight + 10;
            const buttonPadding = 10.0;

            _wasLoading = isLoading(_latestValue);
            final controlsColumn = CupertinoTheme(
              data: const CupertinoThemeData(brightness: Brightness.dark),
              child: Column(
                children: <Widget>[
                  AnimatedOpacity(
                    opacity: controlsNotVisible ? 0.0 : 1.0,
                    duration: _controlsConfiguration.controlsTransitionTime,
                    child: PlayerCupertinoTopBar(
                      controlsConfiguration: _controlsConfiguration,
                      barHeight: 32,
                      iconSize: 18,
                      buttonPadding: buttonPadding,
                      iconColor: iconColor,
                      onExpandCollapse: _onExpandCollapse,
                      onShowMoreClicked: onShowMoreClicked,
                      onMute: _onMute,
                      latestValue: _latestValue,
                    ),
                  ),
                  Expanded(
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        Positioned.fill(
                          child: PlayerCupertinoHitArea(
                            latestValue: _latestValue,
                            controlsNotVisible: controlsNotVisible,
                            onCancelAndRestartTimer: cancelAndRestartTimer,
                            onHideTimerCancel: () => _hideTimer?.cancel(),
                            onChangePlayerControlsNotVisible:
                                changePlayerControlsNotVisible,
                          ),
                        ),
                        if (_wasLoading)
                          PlayerCupertinoLoadingWidget(
                            controlsConfiguration: _controlsConfiguration,
                          )
                        else if (!controlsNotVisible)
                          PlayerCupertinoMiddleRow(
                            controlsConfiguration: _controlsConfiguration,
                            onSkipBack: skipBack,
                            onSkipForward: skipForward,
                            onPlayPause: _onPlayPause,
                            latestValue: _latestValue,
                            iconColor: iconColor,
                          ),
                        Positioned(
                          bottom: 0,
                          left: 0,
                          right: 0,
                          child: PlayerCupertinoNextVideoWidget(
                            controlsConfiguration: _controlsConfiguration,
                          ),
                        ),
                      ],
                    ),
                  ),
                  AnimatedOpacity(
                    opacity: controlsNotVisible ? 0.0 : 1.0,
                    duration: _controlsConfiguration.controlsTransitionTime,
                    onEnd: _onPlayerHide,
                    child: PlayerCupertinoBottomBar(
                      controlsConfiguration: _controlsConfiguration,
                      barHeight: barHeight,
                      iconColor: iconColor,
                      onProgressBarDragStart: () => _hideTimer?.cancel(),
                      onProgressBarDragEnd: _startHideTimer,
                      onProgressBarTapDown: cancelAndRestartTimer,
                      latestValue: _latestValue,
                      onPlayPause: _onPlayPause,
                    ),
                  ),
                ],
              ),
            );

            final isFullScreenSafe =
                _betterPlayerController?.isFullScreen == true;
            return PlayerVideoAreaSemantics(
              semanticsIdentifier: 'better_player_cupertino_video_area',
              child: LayoutBuilder(
                builder: (context, constraints) {
                  return GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTapDown: (TapDownDetails details) {
                      if (_showDoubleTapSeek) {
                        final bool isLeft =
                            details.localPosition.dx < constraints.maxWidth / 2;
                        if (isLeft == _doubleTapIsLeft) {
                          _consumedTapInSeekMode = true;
                          _handleDoubleTapSeek(
                            details.localPosition,
                            constraints.maxWidth,
                          );
                          return;
                        }
                      }
                      _consumedTapInSeekMode = false;
                    },
                    onTap: () {
                      if (_consumedTapInSeekMode) {
                        _consumedTapInSeekMode = false;
                        return;
                      }
                      BetterPlayerMultipleGestureDetector.of(
                        context,
                      )?.onTap?.call();
                      controlsNotVisible
                          ? cancelAndRestartTimer()
                          : changePlayerControlsNotVisible(true);
                    },
                    onDoubleTapDown: (TapDownDetails details) {
                      if (_consumedTapInSeekMode) {
                        _consumedTapInSeekMode = false;
                        return;
                      }
                      _handleDoubleTapSeek(
                        details.localPosition,
                        constraints.maxWidth,
                      );
                    },
                    onDoubleTap: () {
                      BetterPlayerMultipleGestureDetector.of(
                        context,
                      )?.onDoubleTap?.call();
                    },
                    onLongPressStart: (_) => _onLongPressStart(),
                    onLongPressEnd: (_) => _onLongPressEnd(),
                    onLongPressCancel: _onLongPressEnd,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        AbsorbPointer(
                          absorbing: controlsNotVisible,
                          child: isFullScreenSafe
                              ? SafeArea(child: controlsColumn)
                              : controlsColumn,
                        ),
                        BetterPlayerDoubleTapSeekOverlay(
                          visible: _showDoubleTapSeek,
                          isLeft: _doubleTapIsLeft,
                          totalSeconds: _doubleTapSeconds,
                          tapLocalPosition: _doubleTapLocalPosition,
                          parentWidth: constraints.maxWidth,
                          triggerId: _doubleTapTriggerId,
                        ),
                        _buildFastForwardBadge(isFullScreenSafe),
                      ],
                    ),
                  );
                },
              ),
            );
          },
        ),
      ),
    );
  }

  @override
  void dispose() {
    _dispose();
    super.dispose();
  }

  void _dispose() {
    _betterPlayerController?.removeVideoListener(_updateState);
    _hideTimer?.cancel();
    _expandCollapseTimer?.cancel();
    _initTimer?.cancel();
    _doubleTapTimer?.cancel();
    _controlsVisibilityStreamSubscription?.cancel();
  }

  @override
  void didChangeDependencies() {
    final oldController = _betterPlayerController;
    _betterPlayerController = BetterPlayerController.of(context);

    if (oldController != _betterPlayerController) {
      _dispose();
      _initialize();
    }

    super.didChangeDependencies();
  }

  void _onMute() {
    cancelAndRestartTimer();
    if (_latestValue == null) {
      return;
    }

    if (_latestValue?.volume == 0) {
      _betterPlayerController!.setVolume(_latestVolume ?? 0.5);
    } else {
      _latestVolume = _betterPlayerController!.videoPlayerValue?.volume;
      _betterPlayerController!.setVolume(0);
    }
  }

  void _onPlayerHide() {
    final isVisible = !controlsNotVisible;
    if (_lastNotifiedVisibility == isVisible) {
      return;
    }
    _lastNotifiedVisibility = isVisible;
    widget.onControlsVisibilityChanged(isVisible);
  }

  @override
  void cancelAndRestartTimer() {
    _hideTimer?.cancel();
    changePlayerControlsNotVisible(false);
    _startHideTimer();
  }

  Future<void> _initialize() async {
    _lastNotifiedVisibility = null;
    controlsNotVisible = !_betterPlayerController!.controlsAlwaysVisible;
    _betterPlayerController!.addVideoListener(_updateState);

    _updateState();

    if ((_betterPlayerController!.videoPlayerValue?.isPlaying ?? false) ||
        _betterPlayerController!.betterPlayerConfiguration.autoPlay) {
      _startHideTimer();
    }

    if (_controlsConfiguration.showControlsOnInitialize) {
      _initTimer = Timer(const Duration(milliseconds: 200), () {
        changePlayerControlsNotVisible(false);
      });
    }
    _controlsVisibilityStreamSubscription = _betterPlayerController!
        .controlsVisibilityStream
        .listen((state) {
          if (state) {
            cancelAndRestartTimer();
          } else {
            _hideTimer?.cancel();
            changePlayerControlsNotVisible(true);
          }
        });
  }

  void _onExpandCollapse() {
    if (!_betterPlayerController!.controlsAlwaysVisible) {
      changePlayerControlsNotVisible(true);
    }
    _betterPlayerController!.toggleFullScreen();
    _expandCollapseTimer = Timer(
      _controlsConfiguration.controlsTransitionTime,
      () {
        setState(cancelAndRestartTimer);
      },
    );
  }

  void _handleDoubleTapSeek(Offset localPosition, double width) {
    final value = _betterPlayerController?.videoPlayerValue;
    if (value == null || !value.initialized || value.duration == null) {
      return;
    }

    final bool isLeft = localPosition.dx < width / 2;
    if (isLeft && value.position <= Duration.zero) {
      return;
    }

    final int stepMs = isLeft
        ? _controlsConfiguration.backwardSkipTimeInMilliseconds
        : _controlsConfiguration.forwardSkipTimeInMilliseconds;
    final int stepSec = (stepMs / 1000).round().clamp(1, 60);

    final bool isContinuingSameSide =
        _showDoubleTapSeek && _doubleTapIsLeft == isLeft;
    final int nextTotalSeconds = isContinuingSameSide
        ? (_doubleTapSeconds + stepSec)
        : stepSec;
    final Duration basePosition = isContinuingSameSide
        ? (_doubleTapBasePosition ?? value.position)
        : value.position;

    final Duration rawTarget = isLeft
        ? basePosition - Duration(seconds: nextTotalSeconds)
        : basePosition + Duration(seconds: nextTotalSeconds);
    final Duration duration = value.duration!;
    final Duration clampedTarget = rawTarget < Duration.zero
        ? Duration.zero
        : (rawTarget > duration ? duration : rawTarget);

    _betterPlayerController?.seekTo(clampedTarget);

    changePlayerControlsNotVisible(true);
    _doubleTapTimer?.cancel();

    setState(() {
      _doubleTapBasePosition = basePosition;
      _doubleTapSeconds = nextTotalSeconds;
      _doubleTapIsLeft = isLeft;
      _doubleTapLocalPosition = localPosition;
      _doubleTapTriggerId++;
      _showDoubleTapSeek = true;
    });

    _doubleTapTimer = Timer(const Duration(milliseconds: 700), () {
      if (!mounted) return;
      setState(() {
        _showDoubleTapSeek = false;
        _doubleTapBasePosition = null;
      });
    });
  }

  void _onLongPressStart() {
    if (BetterPlayerMultipleGestureDetector.of(context) != null) {
      BetterPlayerMultipleGestureDetector.of(context)!.onLongPress?.call();
    }
    final value = _betterPlayerController?.videoPlayerValue;
    if (value?.initialized != true) return;
    HapticFeedback.selectionClick();
    _previousSpeed = value!.speed;
    changePlayerControlsNotVisible(true);
    _betterPlayerController?.setSpeed(2.0);
    setState(() {
      _isSpeedIncreased = true;
    });
  }

  void _onLongPressEnd() {
    if (!_isSpeedIncreased) return;
    _betterPlayerController?.setSpeed(_previousSpeed);
    setState(() {
      _isSpeedIncreased = false;
    });
  }

  Widget _buildFastForwardBadge(bool isFullScreen) {
    return Positioned(
      top: isFullScreen ? 44 : 12,
      left: 0,
      right: 0,
      child: IgnorePointer(
        child: AnimatedSlide(
          offset: _isSpeedIncreased ? Offset.zero : const Offset(0, -0.2),
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOutCubic,
          child: AnimatedOpacity(
            opacity: _isSpeedIncreased ? 1.0 : 0.0,
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
            child: AnimatedScale(
              scale: _isSpeedIncreased ? 1.0 : 0.88,
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutBack,
              child: Center(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.72),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text(
                        '2x',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(width: 4),
                      _AnimatedFastForwardIcon(active: _isSpeedIncreased),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _onPlayPause() {
    var isFinished = false;

    if (_latestValue?.position != null && _latestValue?.duration != null) {
      isFinished = _latestValue!.position >= _latestValue!.duration!;
    }

    if (_betterPlayerController!.videoPlayerValue?.isPlaying ?? false) {
      changePlayerControlsNotVisible(false);
      _hideTimer?.cancel();
      _betterPlayerController!.pause();
    } else {
      cancelAndRestartTimer();

      if (!(_betterPlayerController!.videoPlayerValue?.initialized ?? false)) {
        if (_betterPlayerController!.betterPlayerDataSource?.liveStream ==
            true) {
          _betterPlayerController!.play();
          _betterPlayerController!.cancelNextVideoTimer();
        }
      } else {
        if (isFinished) {
          _betterPlayerController!.seekTo(Duration.zero);
        }
        _betterPlayerController!.play();
        _betterPlayerController!.cancelNextVideoTimer();
      }
    }
  }

  void _startHideTimer() {
    if (_betterPlayerController!.controlsAlwaysVisible) {
      return;
    }
    _hideTimer = Timer(_controlsConfiguration.controlsHideTime, () {
      changePlayerControlsNotVisible(true);
    });
  }

  void _updateState() {
    if (mounted) {
      final isFinished = isVideoFinished(
        _betterPlayerController!.videoPlayerValue,
      );
      final isLoad = isLoading(_betterPlayerController!.videoPlayerValue);

      if (!controlsNotVisible || isFinished || _wasLoading || isLoad) {
        setState(() {
          _latestValue = _betterPlayerController!.videoPlayerValue;
          if (isVideoFinished(_latestValue)) {
            changePlayerControlsNotVisible(false);
          }
        });
      }
    }
  }
}

class _AnimatedFastForwardIcon extends StatefulWidget {
  final bool active;

  const _AnimatedFastForwardIcon({required this.active});

  @override
  State<_AnimatedFastForwardIcon> createState() =>
      _AnimatedFastForwardIconState();
}

class _AnimatedFastForwardIconState extends State<_AnimatedFastForwardIcon>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    if (widget.active) {
      _controller.repeat();
    }
  }

  @override
  void didUpdateWidget(covariant _AnimatedFastForwardIcon oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.active && !_controller.isAnimating) {
      _controller.repeat();
    } else if (!widget.active && _controller.isAnimating) {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _buildArrow(double phaseOffset) {
    final double phase =
        ((_controller.value - phaseOffset) % 1.0) * 2 * math.pi;
    final double wave =
        (math.sin(phase - math.pi / 2) + 1.0) / 2.0; // 0..1 smooth
    final double opacity = 0.25 + (0.75 * wave);
    final double scale = 0.92 + (0.14 * wave);
    final double dx = 2.0 * wave;

    return Transform.translate(
      offset: Offset(dx, 0),
      child: Transform.scale(
        scale: scale,
        child: Opacity(
          opacity: opacity,
          child: const Icon(
            Icons.play_arrow_rounded,
            color: Colors.white,
            size: 16,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _buildArrow(0.0),
            Transform.translate(
              offset: const Offset(-6, 0),
              child: _buildArrow(0.35),
            ),
          ],
        );
      },
    );
  }
}
