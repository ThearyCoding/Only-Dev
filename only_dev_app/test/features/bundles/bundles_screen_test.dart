import 'package:material_ui/material_ui.dart';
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

  @override
  void setSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  @override
  Future<int?> validatePromoCode(String code) async {
    return code.trim().toUpperCase() == 'WELCOME20' ? 20 : null;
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

    await tester.enterText(find.byType(EditableText).last, 'WELCOME20');
    await tester.tap(find.text('Apply'));
    await tester.pumpAndSettle();
    expect(find.textContaining('20% promo applied'), findsOneWidget);

    await tester.tap(find.text('Confirm Enrollment'));
    await tester.pumpAndSettle();
    expect(find.text('Enrolled'), findsOneWidget);
  });

  testWidgets('BundlesScreen filters learning paths by search query',
      (tester) async {
    const mobileBundle = BundleModel(
      id: 'b1',
      title: 'Full-Stack Mobile Track',
      description: 'Flutter + NestJS',
      price: 79.0,
      courses: [BundleCourseItem(id: 'c1', title: 'Flutter')],
    );
    const cloudBundle = BundleModel(
      id: 'b2',
      title: 'Cloud Architecture Path',
      description: 'Docker + Kubernetes',
      price: 99.0,
      courses: [BundleCourseItem(id: 'c3', title: 'Kubernetes')],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          bundlesProvider.overrideWith(
            (ref) => _FakeBundlesNotifier(
              const BundlesState(items: [mobileBundle, cloudBundle]),
            ),
          ),
        ],
        child: const MaterialApp(home: BundlesScreen()),
      ),
    );

    expect(find.text('Full-Stack Mobile Track'), findsOneWidget);
    expect(find.text('Cloud Architecture Path'), findsOneWidget);

    await tester.enterText(find.byType(EditableText).first, 'Kubernetes');
    await tester.pumpAndSettle();
    expect(find.text('Cloud Architecture Path'), findsOneWidget);
    expect(find.text('Full-Stack Mobile Track'), findsNothing);

    await tester.enterText(find.byType(EditableText).first, 'nonexistent');
    await tester.pumpAndSettle();
    expect(find.text('No matching learning paths'), findsOneWidget);
  });
}
