import 'package:material_ui/material_ui.dart';
import 'dart:math' as math;

class GenerateColor {
  // Function to generate a random color, avoiding black and white
  static Color generateRandomColor() {
    int red = math.Random().nextInt(156) + 50; // Ranges from 50 to 205
    int green = math.Random().nextInt(156) + 50; // Ranges from 50 to 205
    int blue = math.Random().nextInt(156) + 50; // Ranges from 50 to 205
    return Color.fromRGBO(red, green, blue, 1.0);
  }

  /// Parses an API color like `#1e293b` / `1e293b` / `ff1e293b`.
  /// Invalid or missing values fall back to [generateRandomColor].
  static Color fromHex(String? hex) {
    var value = (hex ?? '').trim().replaceFirst('#', '');
    if (value.length == 6) value = 'ff$value';
    final parsed = value.length == 8 ? int.tryParse(value, radix: 16) : null;
    return parsed != null ? Color(parsed) : generateRandomColor();
  }

  // Backward compatibility no-op
  static Future<void> onUserLogin() async {}

  // Function to determine if the background color is light or dark
  static Color getContrastingTextColor(Color backgroundColor) {
    double brightness = backgroundColor.r * 0.299 +
        backgroundColor.g * 0.587 +
        backgroundColor.b * 0.114;
    return brightness > 0.5 ? Colors.black : Colors.white;
  }

  // Generate a random gradient color
  static Gradient generateRandomGradient() {
    return LinearGradient(
      colors: [
        generateRandomColor(),
        generateRandomColor(),
      ],
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
    );
  }
}