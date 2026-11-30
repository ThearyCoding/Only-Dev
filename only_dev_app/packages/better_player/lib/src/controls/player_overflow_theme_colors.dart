import 'package:better_player/src/configuration/player_controls_configuration.dart';
import 'package:material_ui/material_ui.dart';

/// Only Dev patch: when the app runs in dark mode and the overflow menu still
/// uses the default light colors (white sheet / black text & icons), swap them
/// for dark-mode friendly ones. Custom colors are left untouched.
extension PlayerOverflowThemeColors on PlayerControlsConfiguration {
  bool _isDark(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark;

  Color resolvedOverflowModalColor(BuildContext context) =>
      _isDark(context) && overflowModalColor == Colors.white
      ? const Color(0xFF1E293B)
      : overflowModalColor;

  Color resolvedOverflowModalTextColor(BuildContext context) =>
      _isDark(context) && overflowModalTextColor == Colors.black
      ? Colors.white
      : overflowModalTextColor;

  Color resolvedOverflowMenuIconsColor(BuildContext context) =>
      _isDark(context) && overflowMenuIconsColor == Colors.black
      ? Colors.white
      : overflowMenuIconsColor;
}
