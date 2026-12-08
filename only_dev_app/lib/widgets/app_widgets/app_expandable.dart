import 'package:material_ui/material_ui.dart';

/// Holds an expanded/collapsed flag and rebuilds [builder] when it changes
/// (replaces the expandable package's ExpandableNotifier).
class AppExpandable extends StatefulWidget {
  final bool initialExpanded;
  final Widget Function(
      BuildContext context, bool expanded, VoidCallback toggle) builder;

  const AppExpandable({
    super.key,
    required this.builder,
    this.initialExpanded = false,
  });

  @override
  State<AppExpandable> createState() => _AppExpandableState();
}

class _AppExpandableState extends State<AppExpandable> {
  late final ValueNotifier<bool> _expanded =
      ValueNotifier(widget.initialExpanded);

  void _toggle() => _expanded.value = !_expanded.value;

  @override
  void dispose() {
    _expanded.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<bool>(
      valueListenable: _expanded,
      builder: (context, expanded, _) =>
          widget.builder(context, expanded, _toggle),
    );
  }
}

/// Animates between [collapsed] and [expanded] content.
class AppExpandableBody extends StatelessWidget {
  final bool isExpanded;
  final Widget collapsed;
  final Widget expanded;
  final Duration duration;

  const AppExpandableBody({
    super.key,
    required this.isExpanded,
    required this.collapsed,
    required this.expanded,
    this.duration = const Duration(milliseconds: 250),
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedCrossFade(
      firstChild: collapsed,
      secondChild: expanded,
      crossFadeState:
          isExpanded ? CrossFadeState.showSecond : CrossFadeState.showFirst,
      duration: duration,
      sizeCurve: Curves.fastOutSlowIn,
      firstCurve: const Interval(0, 0.5, curve: Curves.easeOut),
      secondCurve: const Interval(0.5, 1, curve: Curves.easeIn),
      alignment: Alignment.topLeft,
    );
  }
}

/// Chevron that turns upside down when [isExpanded].
class AppExpandIcon extends StatelessWidget {
  final bool isExpanded;
  final Color? color;
  final double size;
  final IconData icon;

  const AppExpandIcon({
    super.key,
    required this.isExpanded,
    this.color,
    this.size = 24,
    this.icon = Icons.expand_more,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedRotation(
      turns: isExpanded ? 0.5 : 0,
      duration: const Duration(milliseconds: 250),
      child: Icon(icon, color: color, size: size),
    );
  }
}
