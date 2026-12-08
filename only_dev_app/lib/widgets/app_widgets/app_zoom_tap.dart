import 'package:material_ui/material_ui.dart';

/// Shrinks [child] slightly while pressed, then calls [onTap]
/// (replaces the zoom_tap_animation package, same defaults).
class AppZoomTap extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final double end;
  final Duration beginDuration;
  final Duration endDuration;

  const AppZoomTap({
    super.key,
    required this.child,
    this.onTap,
    this.end = 0.93,
    this.beginDuration = const Duration(milliseconds: 20),
    this.endDuration = const Duration(milliseconds: 120),
  });

  @override
  State<AppZoomTap> createState() => _AppZoomTapState();
}

class _AppZoomTapState extends State<AppZoomTap>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: widget.beginDuration,
    reverseDuration: widget.endDuration,
  );

  late final Animation<double> _scale =
      Tween<double>(begin: 1, end: widget.end).animate(CurvedAnimation(
    parent: _controller,
    curve: Curves.decelerate,
    reverseCurve: Curves.fastOutSlowIn,
  ));

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _press() => _controller.forward();

  void _release() => _controller.reverse();

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTapDown: (_) => _press(),
      onTapCancel: _release,
      onTapUp: (_) {
        // Let the shrink finish before springing back.
        _controller.forward().whenComplete(_release);
        widget.onTap?.call();
      },
      child: ScaleTransition(scale: _scale, child: widget.child),
    );
  }
}
