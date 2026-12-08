import 'package:material_ui/material_ui.dart';

/// Loading state passed to [AppButtonWidget.onTap].
enum ButtonState { idle, busy }

/// Full-width primary button with a loading state.
///
/// [onTap] receives `(startLoading, stopLoading, state)`; the spinner is shown
/// for as long as the returned future runs, and taps are ignored meanwhile.
/// Pass [enabled] instead of styling a disabled look yourself: when false the
/// button stays visible in a theme-aware gray and ignores taps.
class AppButtonWidget extends StatefulWidget {
  final String btnText;
  final dynamic Function(Function, Function, ButtonState)? onTap;

  /// Enabled background. Defaults to the theme's primary color.
  final Color? backgroundColor;
  final double borderRadius;

  /// Enabled text style. Defaults to bold white 15.
  final TextStyle? textStyle;
  final bool enabled;

  const AppButtonWidget({
    super.key,
    this.onTap,
    required this.btnText,
    this.backgroundColor,
    this.borderRadius = 8.0,
    this.textStyle,
    this.enabled = true,
  });

  @override
  AppButtonWidgetState createState() => AppButtonWidgetState();
}

class AppButtonWidgetState extends State<AppButtonWidget> {
  final ValueNotifier<bool> _busy = ValueNotifier(false);

  void _startLoading() {
    if (mounted) _busy.value = true;
  }

  void _stopLoading() {
    if (mounted) _busy.value = false;
  }

  Future<void> _handleTap() async {
    if (_busy.value) return;
    _startLoading();
    try {
      await widget.onTap?.call(_startLoading, _stopLoading, ButtonState.idle);
    } finally {
      _stopLoading();
    }
  }

  @override
  void dispose() {
    _busy.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final enabled = widget.enabled;
    final buttonColor = enabled
        ? (widget.backgroundColor ?? theme.colorScheme.primary)
        : (isDark
            ? Colors.white.withValues(alpha: 0.08)
            : const Color(0xFFE5E7EB));
    final enabledTextStyle = widget.textStyle ??
        const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.bold,
          fontSize: 15,
        );
    final textStyle = enabled
        ? enabledTextStyle
        : enabledTextStyle.copyWith(
            color: isDark ? Colors.white38 : const Color(0xFF9CA3AF),
          );

    return ValueListenableBuilder<bool>(
      valueListenable: _busy,
      builder: (context, busy, _) {
        return Semantics(
          button: true,
          enabled: enabled && !busy,
          child: SizedBox(
            width: double.infinity,
            height: 50,
            child: Material(
              color: buttonColor,
              borderRadius: BorderRadius.circular(widget.borderRadius),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: enabled && !busy && widget.onTap != null
                    ? _handleTap
                    : null,
                child: Center(
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    child: busy
                        ? const SizedBox(
                            key: ValueKey('loader'),
                            width: 22,
                            height: 22,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.5,
                              valueColor:
                                  AlwaysStoppedAnimation<Color>(Colors.white),
                            ),
                          )
                        : Text(
                            widget.btnText,
                            key: const ValueKey('label'),
                            style: textStyle,
                          ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
