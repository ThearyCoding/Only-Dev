import 'package:flutter/material.dart';

/// Manages a floating timestamp preview pill above the progress bar while
/// the user drags to scrub a video.
class BetterPlayerProgressPreviewOverlay {
  OverlayEntry? _entry;
  Offset _position = Offset.zero;
  Duration _current = Duration.zero;
  Duration _total = Duration.zero;

  /// Formats a [Duration] as `mm:ss` or `hh:mm:ss`.
  static String formatDuration(Duration duration) {
    final int totalSeconds = duration.inSeconds.clamp(0, 86400 * 10);
    final int hours = totalSeconds ~/ 3600;
    final int minutes = (totalSeconds % 3600) ~/ 60;
    final int seconds = totalSeconds % 60;
    final String mm = minutes.toString().padLeft(2, '0');
    final String ss = seconds.toString().padLeft(2, '0');
    if (hours > 0) {
      return '$hours:$mm:$ss';
    }
    return '$mm:$ss';
  }

  /// Shows or updates the floating preview pill at the current drag position.
  void showOrUpdate({
    required BuildContext context,
    required Offset globalPosition,
    required Duration current,
    required Duration total,
  }) {
    final RenderObject? renderObject = context.findRenderObject();
    if (renderObject is! RenderBox || renderObject.size.width <= 0) return;

    final Offset barOrigin = renderObject.localToGlobal(Offset.zero);
    final double barWidth = renderObject.size.width;
    final double localX =
        (globalPosition.dx - barOrigin.dx).clamp(0.0, barWidth);
    const double horizontalPadding = 48.0;
    final double clampedX = (barOrigin.dx + localX).clamp(
      barOrigin.dx + horizontalPadding,
      (barOrigin.dx + barWidth - horizontalPadding)
          .clamp(barOrigin.dx + horizontalPadding, double.infinity),
    );

    _position = Offset(clampedX, barOrigin.dy);
    _current = current;
    _total = total;

    if (_entry == null) {
      final OverlayState? overlay = Overlay.maybeOf(context);
      if (overlay == null) return;
      _entry = OverlayEntry(builder: _buildOverlay);
      overlay.insert(_entry!);
    } else {
      _entry!.markNeedsBuild();
    }
  }

  /// Removes the floating preview pill if currently displayed.
  void remove() {
    _entry?.remove();
    _entry = null;
  }

  Widget _buildOverlay(BuildContext context) {
    return Positioned(
      left: _position.dx - 64,
      top: _position.dy - 34,
      width: 128,
      child: IgnorePointer(
        child: Material(
          color: Colors.transparent,
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: Colors.black.withValues(alpha: 0.85),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: Colors.white.withValues(alpha: 0.15),
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.35),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: RichText(
                maxLines: 1,
                text: TextSpan(
                  style: const TextStyle(fontSize: 12, height: 1.2),
                  children: [
                    TextSpan(
                      text: formatDuration(_current),
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    TextSpan(
                      text: ' / ${formatDuration(_total)}',
                      style: const TextStyle(
                        color: Colors.white70,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
