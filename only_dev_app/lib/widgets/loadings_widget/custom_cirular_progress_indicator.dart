import 'package:material_ui/material_ui.dart';

Widget customCirularProgress() => const ColorCyclingProgressIndicator();

/// Spinning indicator whose color cycles through [colors]
/// (replaces the colorful_progress_indicators package).
class ColorCyclingProgressIndicator extends StatefulWidget {
  final List<Color> colors;
  final Duration colorDuration;
  final double strokeWidth;

  const ColorCyclingProgressIndicator({
    super.key,
    this.colors = const [
      Colors.red,
      Colors.green,
      Colors.blue,
      Colors.yellow,
      Colors.purple,
      Colors.orange,
    ],
    this.colorDuration = const Duration(milliseconds: 500),
    this.strokeWidth = 3.0,
  });

  @override
  State<ColorCyclingProgressIndicator> createState() =>
      _ColorCyclingProgressIndicatorState();
}

class _ColorCyclingProgressIndicatorState
    extends State<ColorCyclingProgressIndicator>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: widget.colorDuration * widget.colors.length,
  )..repeat();

  late final Animation<Color?> _color = TweenSequence<Color?>([
    for (var i = 0; i < widget.colors.length; i++)
      TweenSequenceItem(
        tween: ColorTween(
          begin: widget.colors[i],
          end: widget.colors[(i + 1) % widget.colors.length],
        ),
        weight: 1,
      ),
  ]).animate(_controller);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return CircularProgressIndicator(
      strokeWidth: widget.strokeWidth,
      valueColor: _color,
    );
  }
}
