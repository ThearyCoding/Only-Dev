import 'dart:math' as math;
import 'package:flutter/material.dart';

/// YouTube / `double_tap_player_view` style double-tap seek overlay with a
/// full-height curved oval backdrop, tap ripple, animated chevrons, and
/// accumulated seconds label (e.g. `10 seconds`, `20 seconds`).
class BetterPlayerDoubleTapSeekOverlay extends StatefulWidget {
  final bool visible;
  final bool isLeft;
  final int totalSeconds;
  final Offset? tapLocalPosition;
  final double parentWidth;
  final int triggerId;

  const BetterPlayerDoubleTapSeekOverlay({
    super.key,
    required this.visible,
    required this.isLeft,
    required this.totalSeconds,
    required this.tapLocalPosition,
    required this.parentWidth,
    required this.triggerId,
  });

  @override
  State<BetterPlayerDoubleTapSeekOverlay> createState() =>
      _BetterPlayerDoubleTapSeekOverlayState();
}

class _BetterPlayerDoubleTapSeekOverlayState
    extends State<BetterPlayerDoubleTapSeekOverlay>
    with TickerProviderStateMixin {
  late final AnimationController _rippleController;
  late final AnimationController _chevronController;

  @override
  void initState() {
    super.initState();
    _rippleController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 550),
    );
    _chevronController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 850),
    );
    if (widget.visible) {
      _rippleController.forward(from: 0);
      _chevronController.repeat();
    }
  }

  @override
  void didUpdateWidget(covariant BetterPlayerDoubleTapSeekOverlay oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.visible &&
        (widget.triggerId != oldWidget.triggerId || !oldWidget.visible)) {
      _rippleController.forward(from: 0);
      if (!_chevronController.isAnimating) {
        _chevronController.repeat();
      }
    } else if (!widget.visible && oldWidget.visible) {
      _chevronController.stop();
    }
  }

  @override
  void dispose() {
    _rippleController.dispose();
    _chevronController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: AnimatedOpacity(
        opacity: widget.visible ? 1.0 : 0.0,
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOut,
        child: LayoutBuilder(
          builder: (context, constraints) {
            final double ovalWidth = constraints.maxWidth * 0.48;
            final double ovalRadiusValue = constraints.maxHeight;
            final BorderRadius overlayRadius = widget.isLeft
                ? BorderRadius.horizontal(
                    right: Radius.circular(ovalRadiusValue),
                  )
                : BorderRadius.horizontal(
                    left: Radius.circular(ovalRadiusValue),
                  );

            return Align(
              alignment:
                  widget.isLeft ? Alignment.centerLeft : Alignment.centerRight,
              child: SizedBox(
                width: ovalWidth,
                height: constraints.maxHeight,
                child: ClipRRect(
                  borderRadius: overlayRadius,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Container(
                        color: Colors.white.withValues(alpha: 0.14),
                      ),
                      if (widget.tapLocalPosition != null)
                        AnimatedBuilder(
                          animation: _rippleController,
                          builder: (context, _) {
                            return CustomPaint(
                              painter: _TapRipplePainter(
                                center: widget.tapLocalPosition!,
                                progress: Curves.easeOutCubic
                                    .transform(_rippleController.value),
                                isLeft: widget.isLeft,
                                parentWidth: widget.parentWidth,
                              ),
                            );
                          },
                        ),
                      Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            AnimatedBuilder(
                              animation: _chevronController,
                              builder: (context, _) {
                                return Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: List.generate(3, (index) {
                                    final int directionalIndex =
                                        widget.isLeft ? (2 - index) : index;
                                    final double phaseOffset =
                                        directionalIndex * 0.25;
                                    final double phase =
                                        ((_chevronController.value -
                                                    phaseOffset) %
                                                1.0) *
                                            2 *
                                            math.pi;
                                    final double wave =
                                        (math.sin(phase - math.pi / 2) + 1.0) /
                                            2.0;
                                    final double opacity = 0.25 + (0.75 * wave);
                                    final double scale = 0.9 + (0.15 * wave);
                                    return Transform.scale(
                                      scale: scale,
                                      child: Opacity(
                                        opacity: opacity,
                                        child: Icon(
                                          widget.isLeft
                                              ? Icons.arrow_left_rounded
                                              : Icons.arrow_right_rounded,
                                          color: Colors.white,
                                          size: 28,
                                        ),
                                      ),
                                    );
                                  }),
                                );
                              },
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${widget.totalSeconds} seconds',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                shadows: [
                                  Shadow(
                                    color: Colors.black54,
                                    blurRadius: 4,
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _TapRipplePainter extends CustomPainter {
  final Offset center;
  final double progress;
  final bool isLeft;
  final double parentWidth;

  _TapRipplePainter({
    required this.center,
    required this.progress,
    required this.isLeft,
    required this.parentWidth,
  });

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0 || progress >= 1) return;
    final double localX =
        isLeft ? center.dx : (center.dx - (parentWidth - size.width));
    final Offset adjustedCenter = Offset(
      localX.clamp(0.0, size.width),
      center.dy.clamp(0.0, size.height),
    );
    final double maxRadius = math.max(size.width, size.height) * 1.15;
    final double radius = maxRadius * progress;
    final double opacity = (1.0 - progress) * 0.28;

    final paint = Paint()
      ..color = Colors.white.withValues(alpha: opacity)
      ..style = PaintingStyle.fill;
    canvas.drawCircle(adjustedCenter, radius, paint);
  }

  @override
  bool shouldRepaint(covariant _TapRipplePainter oldDelegate) {
    return oldDelegate.progress != progress || oldDelegate.center != center;
  }
}
