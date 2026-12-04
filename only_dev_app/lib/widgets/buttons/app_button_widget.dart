import 'package:material_ui/material_ui.dart';
import 'package:loading_btn/loading_btn.dart';

/// Full-width primary button with a loading state.
///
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
  ButtonState btnState = ButtonState.idle;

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

    return LayoutBuilder(
      builder: (context, constraints) {
        final btnWidth = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : MediaQuery.of(context).size.width;

        return AbsorbPointer(
          absorbing: !enabled || btnState == ButtonState.busy,
          child: Semantics(
            button: true,
            enabled: enabled,
            child: SizedBox(
              width: btnWidth,
              height: 50,
              child: LoadingBtn(
                height: 50,
                borderRadius: widget.borderRadius,
                roundLoadingShape: false,
                animate: true,
                color: buttonColor,
                elevation: 0,
                borderSide: BorderSide.none,
                width: btnWidth,
                loader: Container(
                  padding: const EdgeInsets.all(10),
                  width: 36,
                  height: 36,
                  child: const CircularProgressIndicator(
                    strokeWidth: 2.5,
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                  ),
                ),
                onTap: btnState == ButtonState.idle
                    ? (startLoading, stopLoading, btnState) async {
                        if (mounted) {
                          setState(() {
                            this.btnState = ButtonState.busy;
                          });
                        }

                        startLoading();

                        if (widget.onTap != null) {
                          await widget.onTap!(
                              startLoading, stopLoading, btnState);
                        }

                        if (mounted) {
                          stopLoading();
                          setState(() {
                            this.btnState = ButtonState.idle;
                          });
                        }
                      }
                    : null,
                child: Text(widget.btnText, style: textStyle),
              ),
            ),
          ),
        );
      },
    );
  }
}
