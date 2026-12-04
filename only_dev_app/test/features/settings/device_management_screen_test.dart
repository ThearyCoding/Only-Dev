import 'package:material_ui/material_ui.dart';
import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:flutter_localizations/flutter_localizations.dart'
    show GlobalWidgetsLocalizations;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/device_repository.dart';
import 'package:only_dev_app/features/settings/provider/devices_provider.dart';
import 'package:only_dev_app/features/settings/view/device_management_screen.dart';
import 'package:only_dev_app/generated/l10n.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _FakeDeviceRepository implements DeviceRepository {
  List<DeviceModel> devices = [
    const DeviceModel(
      id: '1',
      userId: 'u1',
      deviceId: 'dev-current',
      fcmToken: 'tok-1',
      platform: 'ios',
      deviceName: 'iPhone 16 Pro Max',
      appVersion: '1.0.0',
      lastActiveAt: '2026-11-30T10:00:00Z',
    ),
    const DeviceModel(
      id: '2',
      userId: 'u1',
      deviceId: 'dev-other',
      fcmToken: 'tok-2',
      platform: 'android',
      deviceName: 'Pixel 9 Pro',
      appVersion: '1.0.0',
      lastActiveAt: '2026-11-29T10:00:00Z',
    ),
  ];

  final List<String> unregisteredIds = [];

  @override
  Future<List<DeviceModel>> getMyDevices() async => List.of(devices);

  @override
  Future<DeviceModel> registerDevice({
    required String deviceId,
    required String fcmToken,
    required String platform,
    String? deviceName,
    String? appVersion,
  }) async {
    return devices.first;
  }

  @override
  Future<void> unregisterDevice(String deviceId) async {
    unregisteredIds.add(deviceId);
    devices.removeWhere((d) => d.deviceId == deviceId);
  }
}

void main() {
  testWidgets('DeviceManagementScreen renders devices and revokes other device',
      (tester) async {
    SharedPreferences.setMockInitialValues({'only_dev_device_id': 'dev-current'});
    final fakeRepo = _FakeDeviceRepository();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          devicesProvider.overrideWith((ref) => DevicesNotifier(fakeRepo)),
        ],
        child: MaterialApp(
          theme: ThemeData(splashFactory: InkRipple.splashFactory),
          supportedLocales: const [Locale('en', '')],
          localizationsDelegates: const [
            AppLocalizations.delegate,
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          home: const DeviceManagementScreen(),
        ),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('iPhone 16 Pro Max'), findsOneWidget);
    expect(find.text('This Device'), findsOneWidget);
    expect(find.text('Pixel 9 Pro'), findsOneWidget);

    // Tap revoke on the other device (only enabled logout icon)
    await tester.tap(find.widgetWithIcon(IconButton, Icons.logout_rounded).last);
    await tester.pumpAndSettle();

    expect(find.text('Remove Device?'), findsOneWidget);
    await tester.tap(find.text('Remove'));
    await tester.pumpAndSettle();

    expect(fakeRepo.unregisteredIds, ['dev-other']);
    expect(find.text('Pixel 9 Pro'), findsNothing);
    expect(find.text('iPhone 16 Pro Max'), findsOneWidget);
  });
}
