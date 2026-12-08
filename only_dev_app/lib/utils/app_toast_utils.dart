import 'dart:async';
import 'dart:io';
import 'package:firebase_core/firebase_core.dart';
import 'package:material_ui/material_ui.dart';
import 'package:toastify_flutter/toastify_flutter.dart';
import '../core/global_navigation.dart';

/// A unified toast utility class using `toastify_flutter`'s toast widget.
///
/// Can be invoked with or without an explicit [BuildContext].
/// When [context] is omitted (or has no overlay), the toast is drawn in the
/// root Navigator's overlay.
class AppToastUtils {
  AppToastUtils._();

  /// Resolves a high-contrast text style to guarantee visibility across light & dark app themes.
  static TextStyle _resolveTextStyle({
    required ToastStyle style,
    required ToastType type,
    TextStyle? customStyle,
  }) {
    if (customStyle != null && customStyle.color != null) {
      return customStyle;
    }

    // Determine readable text color based on toast background style
    final Color defaultColor;
    if (style == ToastStyle.fillColored) {
      // Vibrant filled backgrounds: white text (or dark for yellow warning)
      defaultColor =
          (type == ToastType.warning) ? const Color(0xFF1E293B) : Colors.white;
    } else {
      // Flat, simple, minimal, and flatColored styles have white or light pastel backgrounds
      defaultColor = const Color(0xFF1E293B);
    }

    return TextStyle(
      color: defaultColor,
      fontSize: 14,
      fontWeight: FontWeight.w500,
    ).merge(customStyle);
  }

  static OverlayEntry? _currentEntry;
  static Timer? _dismissTimer;

  /// Finds the overlay to draw the toast in.
  ///
  /// `navigatorKey.currentContext` is the Navigator's own context, which sits
  /// ABOVE the Navigator's Overlay, so `Overlay.of` on it throws "No Overlay
  /// widget found" (toastify_flutter calls it in a post-frame callback, outside
  /// any try/catch). Use the caller's context when it has an overlay, else
  /// the Navigator's overlay directly.
  static OverlayState? _resolveOverlay(BuildContext? context) {
    if (context != null && context.mounted) {
      final overlay = Overlay.maybeOf(context, rootOverlay: true);
      if (overlay != null) return overlay;
    }
    return navigatorKey.currentState?.overlay;
  }

  /// Removes the toast on screen, if any.
  static void dismiss() {
    _dismissTimer?.cancel();
    _dismissTimer = null;
    _currentEntry?.remove();
    _currentEntry = null;
  }

  /// Shows one toast at a time; a new toast replaces the one on screen.
  static void _show(
    ToastType type,
    String message, {
    BuildContext? context,
    required int duration,
    required ToastPosition position,
    required ToastStyle style,
    required ToastAlignment alignment,
    TextStyle? textStyle,
    required TextAlign textAlign,
    required bool onClose,
    required Curve animationCurve,
  }) {
    final resolvedTextStyle = _resolveTextStyle(
      style: style,
      type: type,
      customStyle: textStyle,
    );

    // After the current frame, so it is safe to call during build.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final overlay = _resolveOverlay(context);
      if (overlay == null || !overlay.mounted) return;

      dismiss();
      final entry = OverlayEntry(
        builder: (_) => Positioned(
          top: position == ToastPosition.top ? 50.0 : null,
          bottom: position == ToastPosition.bottom ? 40.0 : null,
          left: 0.0,
          right: 0.0,
          child: SlideOutToast(
            message: message,
            duration: duration,
            position: position,
            alignment: alignment,
            style: style,
            type: type,
            textStyle: resolvedTextStyle,
            textAlign: textAlign,
            onClose: onClose ? dismiss : null,
            animationCurve: animationCurve,
          ),
        ),
      );
      _currentEntry = entry;
      overlay.insert(entry);
      _dismissTimer = Timer(Duration(seconds: duration), () {
        if (identical(_currentEntry, entry)) dismiss();
      });
    });
  }

  /// Displays a success toast notification.
  static void success(
    String message, {
    BuildContext? context,
    int duration = 3,
    ToastPosition position = ToastPosition.top,
    ToastStyle style = ToastStyle.flat,
    ToastAlignment alignment = ToastAlignment.center,
    TextStyle? textStyle,
    TextAlign textAlign = TextAlign.left,
    bool onClose = true,
    Curve animationCurve = Curves.easeInOut,
  }) {
    _show(
      ToastType.success,
      message,
      context: context,
      duration: duration,
      position: position,
      style: style,
      alignment: alignment,
      textStyle: textStyle,
      textAlign: textAlign,
      onClose: onClose,
      animationCurve: animationCurve,
    );
  }

  /// Displays an error toast notification.
  static void error(
    String message, {
    BuildContext? context,
    int duration = 3,
    ToastPosition position = ToastPosition.top,
    ToastStyle style = ToastStyle.flat,
    ToastAlignment alignment = ToastAlignment.center,
    TextStyle? textStyle,
    TextAlign textAlign = TextAlign.left,
    bool onClose = true,
    Curve animationCurve = Curves.easeInOut,
  }) {
    _show(
      ToastType.error,
      message,
      context: context,
      duration: duration,
      position: position,
      style: style,
      alignment: alignment,
      textStyle: textStyle,
      textAlign: textAlign,
      onClose: onClose,
      animationCurve: animationCurve,
    );
  }

  /// Displays a warning toast notification.
  static void warning(
    String message, {
    BuildContext? context,
    int duration = 3,
    ToastPosition position = ToastPosition.top,
    ToastStyle style = ToastStyle.flat,
    ToastAlignment alignment = ToastAlignment.center,
    TextStyle? textStyle,
    TextAlign textAlign = TextAlign.left,
    bool onClose = true,
    Curve animationCurve = Curves.easeInOut,
  }) {
    _show(
      ToastType.warning,
      message,
      context: context,
      duration: duration,
      position: position,
      style: style,
      alignment: alignment,
      textStyle: textStyle,
      textAlign: textAlign,
      onClose: onClose,
      animationCurve: animationCurve,
    );
  }

  /// Displays an informational toast notification.
  static void info(
    String message, {
    BuildContext? context,
    int duration = 3,
    ToastPosition position = ToastPosition.top,
    ToastStyle style = ToastStyle.flat,
    ToastAlignment alignment = ToastAlignment.center,
    TextStyle? textStyle,
    TextAlign textAlign = TextAlign.left,
    bool onClose = true,
    Curve animationCurve = Curves.easeInOut,
  }) {
    _show(
      ToastType.info,
      message,
      context: context,
      duration: duration,
      position: position,
      style: style,
      alignment: alignment,
      textStyle: textStyle,
      textAlign: textAlign,
      onClose: onClose,
      animationCurve: animationCurve,
    );
  }

  /// Displays a toast notification with smart classification based on message keywords and icon.
  static void show(
    String message, {
    BuildContext? context,
    IconData? icon,
    Color? backgroundColor,
    bool showAtTop = true,
    int duration = 3,
    ToastStyle style = ToastStyle.flat,
  }) {
    final lower = message.toLowerCase();
    final isSuccess = lower.contains('success') ||
        lower.contains('completed') ||
        lower.contains('restored') ||
        lower.contains('enrolled') ||
        icon == Icons.check;
    final isError = lower.contains('error') ||
        lower.contains('failed') ||
        lower.contains('fail') ||
        lower.contains('lost') ||
        lower.contains('exception') ||
        lower.contains('not found');
    final isWarning = lower.contains('warning') ||
        lower.contains('already') ||
        lower.contains('requires') ||
        lower.contains('shortly') ||
        lower.contains('no more');

    final pos = showAtTop ? ToastPosition.top : ToastPosition.bottom;

    if (isSuccess) {
      success(
        message,
        context: context,
        duration: duration,
        position: pos,
        style: style,
      );
    } else if (isError) {
      error(
        message,
        context: context,
        duration: duration,
        position: pos,
        style: style,
      );
    } else if (isWarning) {
      warning(
        message,
        context: context,
        duration: duration,
        position: pos,
        style: style,
      );
    } else {
      info(
        message,
        context: context,
        duration: duration,
        position: pos,
        style: style,
      );
    }
  }

  /// Handles common network and general exceptions.
  static void handleError(dynamic error, String message) {
    if (error is SocketException) {
      AppToastUtils.error('No internet connection. Please check your network.');
    } else if (error is TimeoutException) {
      AppToastUtils.error('Connection timed out. Please try again.');
    } else {
      AppToastUtils.error(message);
    }
  }

  /// Displays a user-friendly toast message for Firebase exceptions.
  static void showFirebaseError(FirebaseException exception) {
    String userFriendlyMessage;

    switch (exception.code) {
      case 'account-exists-with-different-credential':
        userFriendlyMessage =
            'An account already exists with a different credential.';
        break;
      case 'invalid-email':
        userFriendlyMessage = 'The email address is not valid.';
        break;
      case 'user-not-found':
        userFriendlyMessage = 'No user found with this email.';
        break;
      case 'wrong-password':
        userFriendlyMessage = 'The password is incorrect.';
        break;
      case 'user-disabled':
        userFriendlyMessage = 'The user has been disabled.';
        break;
      case 'too-many-requests':
        userFriendlyMessage = 'Too many requests. Please try again later.';
        break;
      case 'operation-not-allowed':
        userFriendlyMessage = 'This operation is not allowed.';
        break;
      case 'no-internet':
        userFriendlyMessage =
            'No internet connection. Please check your network settings.';
        break;
      case 'requires-internet':
        userFriendlyMessage =
            'This action requires an internet connection. Please connect to the internet and try again.';
        break;
      case 'permission-denied':
        userFriendlyMessage =
            'You do not have permission to access this resource.';
        break;
      case 'unavailable':
        userFriendlyMessage =
            'The service is currently unavailable. Please try again later.';
        break;
      case 'deadline-exceeded':
        userFriendlyMessage =
            'The operation took too long to complete. Please try again later.';
        break;
      case 'not-found':
        userFriendlyMessage = 'The requested resource was not found.';
        break;
      case 'object-not-found':
        userFriendlyMessage = 'No object exists at the desired reference.';
        break;
      case 'bucket-not-found':
        userFriendlyMessage = 'No bucket is configured for Cloud Storage.';
        break;
      case 'project-not-found':
        userFriendlyMessage = 'No project is configured for Cloud Storage.';
        break;
      case 'quota-exceeded':
        userFriendlyMessage =
            'Quota on your Cloud Storage bucket has been exceeded.';
        break;
      case 'unauthenticated':
        userFriendlyMessage =
            'User is unauthenticated. Please authenticate and try again.';
        break;
      case 'unauthorized':
        userFriendlyMessage =
            'User is not authorized to perform the desired action.';
        break;
      case 'retry-limit-exceeded':
        userFriendlyMessage =
            'The maximum time limit on an operation (upload, download, delete, etc.) has been exceeded. Try again.';
        break;
      case 'invalid-checksum':
        userFriendlyMessage =
            'File on the client does not match the checksum of the file received by the server. Try uploading again.';
        break;
      case 'canceled':
        userFriendlyMessage = 'The operation was canceled.';
        break;
      default:
        userFriendlyMessage =
            'An unexpected error occurred: ${exception.message ?? 'Unknown error'}';
        break;
    }
    AppToastUtils.error(userFriendlyMessage);
  }

  /// Closes the currently displayed toast, if any.
  static void close() => dismiss();
}
