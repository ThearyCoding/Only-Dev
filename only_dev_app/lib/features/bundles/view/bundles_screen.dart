import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/features/bundles/model/bundle_model.dart';
import 'package:only_dev_app/features/bundles/provider/bundles_provider.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/widgets/app_widgets/app_textfield_widget.dart';

class BundlesScreen extends ConsumerWidget {
  const BundlesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(bundlesProvider);
    final notifier = ref.read(bundlesProvider.notifier);
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Learning Paths'),
      ),
      body: RefreshIndicator(
        onRefresh: notifier.loadBundles,
        child: state.isLoading && state.items.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : state.items.isEmpty
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(24),
                    children: [
                      const SizedBox(height: 100),
                      Icon(
                        Icons.layers_outlined,
                        size: 64,
                        color: colorScheme.primary,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'No Learning Paths Available',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ],
                  )
                : ListView.separated(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    itemCount: state.items.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final bundle = state.items[index];
                      return Card(
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: BorderSide(color: colorScheme.outlineVariant),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      bundle.title,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium
                                          ?.copyWith(
                                              fontWeight: FontWeight.bold),
                                    ),
                                  ),
                                  Text(
                                    '\$${bundle.price.toStringAsFixed(2)}',
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleMedium
                                        ?.copyWith(
                                          color: colorScheme.primary,
                                          fontWeight: FontWeight.bold,
                                        ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                bundle.description,
                                style: Theme.of(context)
                                    .textTheme
                                    .bodySmall
                                    ?.copyWith(
                                        color: colorScheme.onSurfaceVariant),
                              ),
                              const SizedBox(height: 10),
                              Wrap(
                                spacing: 6,
                                runSpacing: 6,
                                children: [
                                  Chip(
                                    label: Text(
                                      '${bundle.courses.length} courses',
                                    ),
                                    visualDensity: VisualDensity.compact,
                                  ),
                                  if (bundle.discountPercent > 0)
                                    Chip(
                                      label: Text(
                                        'Save ${bundle.discountPercent}%',
                                      ),
                                      visualDensity: VisualDensity.compact,
                                    ),
                                ],
                              ),
                              if (bundle.courses.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                ...bundle.courses.map(
                                  (course) => InkWell(
                                    borderRadius: BorderRadius.circular(8),
                                    onTap: () => context.push(
                                      RoutesPath.detailCourseScreen,
                                      extra: {
                                        'categoryId': course.categoryId ?? 'all',
                                        'courseId': course.id,
                                      },
                                    ),
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                          vertical: 4),
                                      child: Row(
                                        children: [
                                          Icon(
                                            Icons.check_circle_outline,
                                            size: 16,
                                            color: colorScheme.primary,
                                          ),
                                          const SizedBox(width: 6),
                                          Expanded(
                                            child: Text(
                                              course.title,
                                              style: Theme.of(context)
                                                  .textTheme
                                                  .bodySmall,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                          Icon(
                                            Icons.chevron_right,
                                            size: 16,
                                            color: colorScheme.onSurfaceVariant,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                              const SizedBox(height: 12),
                              SizedBox(
                                width: double.infinity,
                                child: FilledButton.icon(
                                  onPressed: state.enrollingBundleId ==
                                              bundle.id ||
                                          state.enrolledBundleIds
                                              .contains(bundle.id)
                                      ? null
                                      : () => _showCheckoutSheet(
                                            context,
                                            bundle,
                                            notifier,
                                          ),
                                  icon: Icon(
                                    state.enrolledBundleIds.contains(bundle.id)
                                        ? Icons.check
                                        : Icons.school_outlined,
                                    size: 18,
                                  ),
                                  label: Text(
                                    state.enrollingBundleId == bundle.id
                                        ? 'Enrolling...'
                                        : state.enrolledBundleIds
                                                .contains(bundle.id)
                                            ? 'Enrolled'
                                            : 'Enroll in Bundle',
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
      ),
    );
  }

  Future<void> _showCheckoutSheet(
    BuildContext context,
    BundleModel bundle,
    BundlesNotifier notifier,
  ) async {
    final couponController = TextEditingController();
    final confirmed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (sheetContext) {
        return Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            20,
            20,
            20 + MediaQuery.of(sheetContext).viewInsets.bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Enroll in ${bundle.title}',
                style: Theme.of(sheetContext)
                    .textTheme
                    .titleMedium
                    ?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 6),
              Text(
                '${bundle.courses.length} courses · \$${bundle.price.toStringAsFixed(2)}',
                style: Theme.of(sheetContext).textTheme.bodyMedium,
              ),
              const SizedBox(height: 14),
              AppTextField(
                controller: couponController,
                labelText: 'Promo Code (Optional)',
                hintText: 'e.g. WELCOME20',
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: () => Navigator.of(sheetContext).pop(true),
                  child: const Text('Confirm Enrollment'),
                ),
              ),
            ],
          ),
        );
      },
    );

    if (confirmed != true) {
      couponController.dispose();
      return;
    }

    final code = couponController.text.trim();
    couponController.dispose();
    final ok = await notifier.enrollBundle(
      bundle.id,
      couponCode: code.isEmpty ? null : code,
    );
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok ? 'Enrolled in ${bundle.title}' : 'Failed to enroll in bundle',
        ),
      ),
    );
  }
}
