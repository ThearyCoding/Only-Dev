import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import '../data/repositories/device_repository.dart';
import '../di/dependency_injection.dart';
import '../firebase_options.dart';
import '../routes/app_routes.dart';
import 'local_notification_service.dart';

class FirebaseMessagingService {
  static const String _lastSyncedTokenKey = 'last_synced_fcm_token';
  static const String _deviceIdKey = 'only_dev_device_id';
  static StreamSubscription<String>? _tokenRefreshSubscription;

  static Future<String> _getOrCreateDeviceId(SharedPreferences prefs) async {
    final existing = prefs.getString(_deviceIdKey);
    if (existing != null && existing.isNotEmpty) return existing;
    final generated = const Uuid().v4();
    await prefs.setString(_deviceIdKey, generated);
    return generated;
  }

  static String _resolvePlatform() {
    if (kIsWeb) return 'web';
    return switch (defaultTargetPlatform) {
      TargetPlatform.iOS => 'ios',
      TargetPlatform.android => 'android',
      TargetPlatform.macOS => 'macos',
      TargetPlatform.windows => 'windows',
      TargetPlatform.linux => 'linux',
      _ => 'unknown',
    };
  }

  static Future<void> initialize() async {
    try {
      await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform);
      await SharedPreferences.getInstance();
      FirebaseMessaging messaging = FirebaseMessaging.instance;
      await messaging.requestPermission(
        alert: true,
        announcement: false,
        badge: true,
        carPlay: false,
        criticalAlert: false,
        provisional: false,
        sound: true,
      );
      FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);
      LocalNotificationService.initialize(AppRoutes.router);
      final message = await FirebaseMessaging.instance.getInitialMessage();
      if (message != null && message.data.isNotEmpty) {
        Future.delayed(const Duration(seconds: 1), () {
          LocalNotificationService.handleNotificationTap(
              jsonEncode(message.data));
        });
      }
    } catch (e) {
      debugPrint('FirebaseMessagingService initialization error: $e');
    }
  }

  /// Registers/updates this device session via `POST /api/v1/devices/register`.
  static Future<void> syncFcmToken() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final jwt = prefs.getString('jwt_access_token');
      if (jwt == null || jwt.isEmpty) return;

      final deviceId = await _getOrCreateDeviceId(prefs);
      final platform = _resolvePlatform();
      final token = await FirebaseMessaging.instance.getToken();

      if (token != null && token.isNotEmpty) {
        final lastSynced = prefs.getString(_lastSyncedTokenKey);
        if (lastSynced != token) {
          await locator<DeviceRepository>().registerDevice(
            deviceId: deviceId,
            fcmToken: token,
            platform: platform,
          );
          await prefs.setString(_lastSyncedTokenKey, token);
        }
      }

      _tokenRefreshSubscription ??=
          FirebaseMessaging.instance.onTokenRefresh.listen((newToken) async {
        try {
          final currentPrefs = await SharedPreferences.getInstance();
          final currentJwt = currentPrefs.getString('jwt_access_token');
          if (currentJwt == null || currentJwt.isEmpty || newToken.isEmpty) {
            return;
          }
          final currentDeviceId = await _getOrCreateDeviceId(currentPrefs);
          await locator<DeviceRepository>().registerDevice(
            deviceId: currentDeviceId,
            fcmToken: newToken,
            platform: platform,
          );
          await currentPrefs.setString(_lastSyncedTokenKey, newToken);
        } catch (e) {
          debugPrint('FCM token refresh sync failed: $e');
        }
      });
    } catch (e) {
      // Expected on iOS Simulator without APNs; fail silently.
      debugPrint('FirebaseMessagingService.syncFcmToken skipped: $e');
    }
  }

  /// Unregisters only this device session via `DELETE /api/v1/devices/:deviceId`.
  static Future<void> unregisterFcmToken() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final deviceId = prefs.getString(_deviceIdKey);
      if (deviceId != null && deviceId.isNotEmpty) {
        await locator<DeviceRepository>().unregisterDevice(deviceId);
        await prefs.remove(_lastSyncedTokenKey);
      }
    } catch (e) {
      debugPrint('FirebaseMessagingService.unregisterFcmToken error: $e');
    }
  }

  @pragma('vm:entry-point')
  static Future<void> _firebaseMessagingBackgroundHandler(
      RemoteMessage message) async {
    await Firebase.initializeApp(
        options: DefaultFirebaseOptions.currentPlatform);
    final title =
        message.data['title'] ?? message.notification?.title ?? '';
    final body = message.data['body'] ?? message.notification?.body ?? '';
    if (title.isEmpty && body.isEmpty) return;
    LocalNotificationService.showNotification(
      title: title,
      body: body,
      payload:
          message.data.map((key, value) => MapEntry(key, value.toString())),
    );
  }

  static void configureMessageHandlers() {
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      final title =
          message.data['title'] ?? message.notification?.title ?? '';
      final body = message.data['body'] ?? message.notification?.body ?? '';
      if (title.isNotEmpty || body.isNotEmpty) {
        LocalNotificationService.showNotification(
          title: title,
          body: body,
          payload:
              message.data.map((key, value) => MapEntry(key, value.toString())),
        );
      }
    });

    FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
      if (message.data.isNotEmpty) {
        LocalNotificationService.handleNotificationTap(
            jsonEncode(message.data));
      }
    });
  }
}
