import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

/// One slice of an [AppDonutChart].
class DonutSegment {
  final double value;
  final Color color;

  const DonutSegment({required this.value, required this.color});
}

/// Lightweight donut chart (replaces fl_chart's PieChart for simple rings).
///
/// Segments are drawn clockwise from 3 o'clock, proportional to their value,
/// separated by [gap] logical pixels.
class AppDonutChart extends StatelessWidget {
  final List<DonutSegment> segments;
  final double size;
  final double thickness;
  final double gap;

  const AppDonutChart({
    super.key,
    required this.segments,
    this.size = 100,
    this.thickness = 12,
    this.gap = 2,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: size,
      child: CustomPaint(
        painter: _DonutPainter(segments, thickness, gap),
      ),
    );
  }
}

class _DonutPainter extends CustomPainter {
  final List<DonutSegment> segments;
  final double thickness;
  final double gap;

  _DonutPainter(this.segments, this.thickness, this.gap);

  @override
  void paint(Canvas canvas, Size size) {
    final total =
        segments.fold<double>(0, (sum, s) => sum + math.max(s.value, 0));
    if (total <= 0) return;

    final radius = (math.min(size.width, size.height) - thickness) / 2;
    final rect =
        Rect.fromCircle(center: size.center(Offset.zero), radius: radius);
    final visible = segments.where((s) => s.value > 0).length;
    final gapAngle = visible > 1 ? gap / radius : 0.0;

    var start = 0.0;
    for (final s in segments) {
      if (s.value <= 0) continue;
      final sweep = s.value / total * 2 * math.pi;
      final paint = Paint()
        ..color = s.color
        ..style = PaintingStyle.stroke
        ..strokeWidth = thickness;
      canvas.drawArc(
        rect,
        start + gapAngle / 2,
        math.max(sweep - gapAngle, 0.001),
        false,
        paint,
      );
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(_DonutPainter old) =>
      old.thickness != thickness ||
      old.gap != gap ||
      old.segments.length != segments.length ||
      [
        for (var i = 0; i < segments.length; i++)
          old.segments[i].value != segments[i].value ||
              old.segments[i].color != segments[i].color,
      ].any((changed) => changed);
}
