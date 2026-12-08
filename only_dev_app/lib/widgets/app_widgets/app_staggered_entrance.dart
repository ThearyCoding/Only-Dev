import 'package:material_ui/material_ui.dart';

/// Fades and slides [child] in, delayed by its [index] in a list
/// (replaces flutter_staggered_animations' staggeredList + Slide + FadeIn).
class AppStaggeredEntrance extends StatefulWidget {
  final int index;
  final Widget child;
  final Duration duration;
  final double verticalOffset;

  const AppStaggeredEntrance({
    super.key,
    required this.index,
    required this.child,
    this.duration = const Duration(milliseconds: 300),
    this.verticalOffset = 30,
  });

  @override
  State<AppStaggeredEntrance> createState() => _AppStaggeredEntranceState();
}

class _AppStaggeredEntranceState extends State<AppStaggeredEntrance>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller =
      AnimationController(vsync: this, duration: widget.duration);
  late final Animation<double> _curve =
      CurvedAnimation(parent: _controller, curve: Curves.ease);

  @override
  void initState() {
    super.initState();
    // Same spacing as the package: each item starts duration / 6 later.
    Future.delayed(widget.duration * (widget.index / 6), () {
      if (mounted) _controller.forward();
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _curve,
      child: widget.child,
      builder: (context, child) => Opacity(
        opacity: _curve.value,
        child: Transform.translate(
          offset: Offset(0, widget.verticalOffset * (1 - _curve.value)),
          child: child,
        ),
      ),
    );
  }
}
