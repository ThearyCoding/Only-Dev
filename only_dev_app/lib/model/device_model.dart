/// Represents a registered client device session for multi-device push
/// notifications and session tracking.
class DeviceModel {
  final String id;
  final String userId;
  final String deviceId;
  final String fcmToken;
  final String platform;
  final String deviceName;
  final String appVersion;
  final bool isActive;
  final String? lastActiveAt;

  const DeviceModel({
    required this.id,
    required this.userId,
    required this.deviceId,
    required this.fcmToken,
    required this.platform,
    this.deviceName = '',
    this.appVersion = '',
    this.isActive = true,
    this.lastActiveAt,
  });

  factory DeviceModel.fromMap(Map<String, dynamic> map) {
    return DeviceModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      userId: (map['user_id'] ?? map['userId'] ?? '').toString(),
      deviceId: (map['device_id'] ?? map['deviceId'] ?? '').toString(),
      fcmToken: (map['fcm_token'] ?? map['fcmToken'] ?? '').toString(),
      platform: (map['platform'] ?? 'unknown').toString(),
      deviceName: (map['device_name'] ?? map['deviceName'] ?? '').toString(),
      appVersion: (map['app_version'] ?? map['appVersion'] ?? '').toString(),
      isActive: (map['is_active'] ?? map['isActive'] ?? true) == true,
      lastActiveAt: (map['last_active_at'] ?? map['lastActiveAt'])?.toString(),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'user_id': userId,
      'device_id': deviceId,
      'fcm_token': fcmToken,
      'platform': platform,
      'device_name': deviceName,
      'app_version': appVersion,
      'is_active': isActive,
      if (lastActiveAt != null) 'last_active_at': lastActiveAt,
    };
  }
}
