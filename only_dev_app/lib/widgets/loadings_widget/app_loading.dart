import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'custom_cirular_progress_indicator.dart';

enum _LoadingKind { loading, success, error }

class _LoadingState {
  final _LoadingKind kind;
  final String? status;

  const _LoadingState(this.kind, this.status);
}

/// App-wide blocking loading overlay (replaces flutter_easyloading).
///
/// Mount it once with `MaterialApp(builder: AppLoading.init())`, then call
/// [show] / [dismiss] / [showSuccess] / [showError] from anywhere.
class AppLoading {
  AppLoading._();

  static final ValueNotifier<_LoadingState?> _state = ValueNotifier(null);
  static Timer? _autoDismiss;

  static const Duration _toastDuration = Duration(seconds: 2);

  static bool get isShow => _state.value != null;

  static Future<void> show({String? status}) async {
    _autoDismiss?.cancel();
    _state.value = _LoadingState(_LoadingKind.loading, status);
  }

  static Future<void> showSuccess(String status) =>
      _showToast(_LoadingKind.success, status);

  static Future<void> showError(String status) =>
      _showToast(_LoadingKind.error, status);

  static Future<void> dismiss() async {
    _autoDismiss?.cancel();
    _state.value = null;
  }

  static Future<void> _showToast(_LoadingKind kind, String status) async {
    _autoDismiss?.cancel();
    _state.value = _LoadingState(kind, status);
    _autoDismiss = Timer(_toastDuration, () => _state.value = null);
  }

  /// `MaterialApp.builder` that stacks the overlay above every route.
  static TransitionBuilder init() {
    return (context, child) => Stack(
          children: [
            if (child != null) child,
            ValueListenableBuilder<_LoadingState?>(
              valueListenable: _state,
              builder: (context, state, _) =>
                  state == null ? const SizedBox.shrink() : _Overlay(state),
            ),
          ],
        );
  }
}

class _Overlay extends StatelessWidget {
  final _LoadingState state;

  const _Overlay(this.state);

  @override
  Widget build(BuildContext context) {
    final indicator = switch (state.kind) {
      _LoadingKind.loading => const SizedBox.square(
          dimension: 40,
          child: ColorCyclingProgressIndicator(),
        ),
      _LoadingKind.success =>
        const Icon(Icons.check_circle_outline, color: Colors.white, size: 40),
      _LoadingKind.error =>
        const Icon(Icons.error_outline, color: Colors.white, size: 40),
    };

    return Positioned.fill(
      // Blocks touches to the app below; a tap dismisses (as before).
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: AppLoading.dismiss,
        child: ColoredBox(
          color: Colors.black.withValues(alpha: .3),
          child: Center(
            child: Container(
              constraints: const BoxConstraints(minWidth: 70, maxWidth: 260),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.black,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  indicator,
                  if (state.status?.isNotEmpty ?? false) ...[
                    const SizedBox(height: 12),
                    Text(
                      state.status!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 14,
                        decoration: TextDecoration.none,
                        fontWeight: FontWeight.normal,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
