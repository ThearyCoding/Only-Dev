import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/core/global_navigation.dart';
import 'package:only_dev_app/utils/app_toast_utils.dart';

void main() {
  testWidgets(
      'toast without a context uses the navigator overlay '
      '(no "No Overlay widget found")', (tester) async {
    await tester.pumpWidget(MaterialApp(
      navigatorKey: navigatorKey,
      home: const Scaffold(body: SizedBox()),
    ));

    AppToastUtils.error('Something failed');
    await tester.pump(); // post-frame callback inserts the toast
    await tester.pump(const Duration(milliseconds: 600));

    expect(tester.takeException(), isNull);
    expect(find.text('Something failed'), findsOneWidget);

    // A second toast replaces the first one.
    AppToastUtils.success('Saved successfully');
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.text('Something failed'), findsNothing);
    expect(find.text('Saved successfully'), findsOneWidget);

    // Auto-dismissed after `duration` (3 s).
    await tester.pump(const Duration(seconds: 4));
    await tester.pumpAndSettle();
    expect(find.text('Saved successfully'), findsNothing);
  });
}
