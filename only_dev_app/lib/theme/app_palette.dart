import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/core/app_style.dart';

/// The app-wide UI palette, taken from the theme (`AppStyle`).
///
/// Rule of thumb: neutral surfaces and icons, the brand color ([accent]) for
/// the one or two things that should stand out, red ([danger]) only for
/// destructive actions. Don't give rows their own hues.
class AppPalette {
  final bool isDark;
  final Color accent;

  const AppPalette._(this.isDark, this.accent);

  factory AppPalette.of(BuildContext context) {
    final theme = Theme.of(context);
    return AppPalette._(
      theme.brightness == Brightness.dark,
      theme.colorScheme.primary,
    );
  }

  /// Card background (matches the app's dark surface, not a separate slate).
  Color get card => isDark ? AppStyle.darkSurface : Colors.white;
  Color get border =>
      isDark ? Colors.white.withValues(alpha: 0.08) : const Color(0xFFE5E7EB);
  Color get divider =>
      isDark ? Colors.white.withValues(alpha: 0.06) : const Color(0xFFF1F1F1);

  Color get textPrimary => isDark ? Colors.white : const Color(0xFF111827);
  Color get textSecondary => isDark ? Colors.white60 : const Color(0xFF6B7280);
  Color get textMuted => isDark ? Colors.white38 : const Color(0xFF9CA3AF);

  /// Menu / stat icons: one neutral tone on a neutral tile.
  Color get icon => isDark ? Colors.white70 : const Color(0xFF4B5563);
  Color get iconTile =>
      isDark ? Colors.white.withValues(alpha: 0.06) : const Color(0xFFF3F4F6);

  Color get accentSoft => accent.withValues(alpha: isDark ? 0.18 : 0.12);

  Color get danger => AppStyle.error;
  Color get dangerSoft => AppStyle.error.withValues(alpha: 0.12);

  List<BoxShadow> get cardShadow => isDark
      ? const []
      : [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ];

  BoxDecoration cardDecoration({double radius = 16}) => BoxDecoration(
        color: card,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: border),
        boxShadow: cardShadow,
      );
}
