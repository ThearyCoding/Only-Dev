import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/features/coupons/provider/coupon_provider.dart';
import 'package:only_dev_app/widgets/app_widgets/app_textfield_widget.dart';

class PromoCodeField extends ConsumerStatefulWidget {
  const PromoCodeField({
    super.key,
    required this.courseId,
    this.onApplied,
  });

  final String courseId;
  final void Function(String code, int discountPercent)? onApplied;

  @override
  ConsumerState<PromoCodeField> createState() => _PromoCodeFieldState();
}

class _PromoCodeFieldState extends ConsumerState<PromoCodeField> {
  final TextEditingController _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _apply() async {
    final code = _controller.text.trim();
    if (code.isEmpty) return;
    final res = await ref.read(couponProvider.notifier).validate(
          code: code,
          courseId: widget.courseId,
        );
    if (res != null && res.valid) {
      widget.onApplied?.call(res.code, res.discountPercent);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(couponProvider);
    final colorScheme = Theme.of(context).colorScheme;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Expanded(
              child: AppTextField(
                controller: _controller,
                labelText: 'Promo Code',
                hintText: 'Enter code (e.g. LAUNCH25)',
              ),
            ),
            const SizedBox(width: 8),
            FilledButton(
              onPressed: state.isLoading ? null : _apply,
              child: state.isLoading
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Apply'),
            ),
          ],
        ),
        if (state.error != null) ...[
          const SizedBox(height: 6),
          Text(
            state.error!,
            style: Theme.of(context)
                .textTheme
                .bodySmall
                ?.copyWith(color: colorScheme.error),
          ),
        ],
        if (state.validated != null && state.validated!.valid) ...[
          const SizedBox(height: 6),
          Text(
            'Applied ${state.validated!.code}: ${state.validated!.discountPercent}% discount',
            style: Theme.of(context)
                .textTheme
                .bodySmall
                ?.copyWith(color: colorScheme.primary, fontWeight: FontWeight.w600),
          ),
        ],
      ],
    );
  }
}
