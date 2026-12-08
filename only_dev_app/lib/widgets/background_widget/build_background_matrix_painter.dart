import 'package:only_dev_app/widgets/background-widget/custom_painter_matrix.dart';
import 'package:material_ui/material_ui.dart';


class MatrixBackground extends StatelessWidget {
  const MatrixBackground({super.key});

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final color = colorScheme.brightness == Brightness.dark
        ? Colors.black.withValues(alpha: .5)
        : Colors.black26;
    return CustomPaint(
      painter: MatrixPainter(context),
      child: Container(
        decoration: BoxDecoration(
          color: color,
        ),
      ),
    );
  }
}