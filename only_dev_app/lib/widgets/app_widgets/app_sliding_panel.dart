import 'package:material_ui/material_ui.dart';

/// Opens / closes an [AppSlidingPanel] from outside.
class AppSlidingPanelController {
  _AppSlidingPanelState? _state;

  bool get isAttached => _state != null;
  bool get isOpen => _state?._controller.value == 1;

  Future<void> open() async => _state?._controller.fling(velocity: 1);
  Future<void> close() async => _state?._controller.fling(velocity: -1);
}

/// Bottom sheet that slides up over [body] (replaces sliding_up_panel for a
/// panel that is hidden when closed). The tree is always `Stack[body, panel]`
/// so opening it never rebuilds [body] in a new place.
class AppSlidingPanel extends StatefulWidget {
  final Widget body;
  final Widget panel;
  final double maxHeight;
  final Color? color;
  final BorderRadius borderRadius;
  final AppSlidingPanelController? controller;
  final VoidCallback? onPanelOpened;
  final VoidCallback? onPanelClosed;

  const AppSlidingPanel({
    super.key,
    required this.body,
    required this.panel,
    this.maxHeight = 600,
    this.color,
    this.borderRadius = const BorderRadius.vertical(top: Radius.circular(16)),
    this.controller,
    this.onPanelOpened,
    this.onPanelClosed,
  });

  @override
  State<AppSlidingPanel> createState() => _AppSlidingPanelState();
}

class _AppSlidingPanelState extends State<AppSlidingPanel>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 300),
  )..addStatusListener(_onStatus);

  double _height = 0;

  @override
  void initState() {
    super.initState();
    widget.controller?._state = this;
  }

  @override
  void didUpdateWidget(AppSlidingPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller?._state = null;
      widget.controller?._state = this;
    }
  }

  void _onStatus(AnimationStatus status) {
    if (status == AnimationStatus.completed) widget.onPanelOpened?.call();
    if (status == AnimationStatus.dismissed) widget.onPanelClosed?.call();
  }

  void _onDragUpdate(DragUpdateDetails d) {
    if (_height <= 0) return;
    _controller.value -= (d.primaryDelta ?? 0) / _height;
  }

  void _onDragEnd(DragEndDetails d) {
    final velocity = d.primaryVelocity ?? 0;
    if (velocity.abs() > 365) {
      _controller.fling(velocity: velocity > 0 ? -1 : 1);
    } else {
      _controller.fling(velocity: _controller.value > 0.5 ? 1 : -1);
    }
  }

  @override
  void dispose() {
    widget.controller?._state = null;
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        _height = widget.maxHeight.clamp(0.0, constraints.maxHeight);
        return Stack(
          children: [
            Positioned.fill(child: widget.body),
            AnimatedBuilder(
              animation: _controller,
              builder: (context, child) => Positioned(
                left: 0,
                right: 0,
                bottom: -_height * (1 - _controller.value),
                height: _height,
                child: Offstage(
                  offstage: _controller.value == 0,
                  child: child,
                ),
              ),
              child: GestureDetector(
                onVerticalDragUpdate: _onDragUpdate,
                onVerticalDragEnd: _onDragEnd,
                child: Material(
                  color: widget.color ?? Theme.of(context).canvasColor,
                  borderRadius: widget.borderRadius,
                  elevation: 8,
                  clipBehavior: Clip.antiAlias,
                  child: widget.panel,
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
