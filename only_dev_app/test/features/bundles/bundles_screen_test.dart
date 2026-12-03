import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/bundles/model/bundle_model.dart';
import 'package:only_dev_app/features/bundles/provider/bundles_provider.dart';
import 'package:only_dev_app/features/bundles/view/bundles_screen.dart';

class _FakeBundlesNotifier extends StateNotifier<BundlesState>
    implements BundlesNotifier {
  _FakeBundlesNotifier(super.state);

  @override
  Future<void> loadBundles() async {}

  @override
  Future<bool> enrollBundle(String bundleId, {String? couponCode}) async {
    state = state.copyWith(
      enrolledBundleIds: {...state.enrolledBundleIds, bundleId},
    );
    return true;
  }
}

void main() {
  testWidgets('BundlesScreen renders learning path title, price, and savings',
      (tester) async {
    const bundle = BundleModel(
      id: 'b1',
      title: 'Full-Stack Mobile Track',
      description: 'Flutter + NestJS',
      price: 79.0,
      discountPercent: 20,
      courses: [
        BundleCourseItem(id: 'c1', title: 'Flutter'),
        BundleCourseItem(id: 'c2', title: 'NestJS'),
      ],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          bundlesProvider.overrideWith(
            (ref) => _FakeBundlesNotifier(const BundlesState(items: [bundle])),
          ),
        ],
        child: const MaterialApp(home: BundlesScreen()),
      ),
    );

    expect(find.text('Learning Paths'), findsOneWidget);
    expect(find.text('Full-Stack Mobile Track'), findsOneWidget);
    expect(find.text('\$79.00'), findsOneWidget);
    expect(find.text('2 courses'), findsOneWidget);
    expect(find.text('Save 20%'), findsOneWidget);
    expect(find.text('Enroll in Bundle'), findsOneWidget);

    await tester.tap(find.text('Enroll in Bundle'));
    await tester.pumpAndSettle();
    expect(find.text('Confirm Enrollment'), findsOneWidget);

    await tester.tap(find.text('Confirm Enrollment'));
    await tester.pumpAndSettle();
    expect(find.text('Enrolled'), findsOneWidget);
  });
}
