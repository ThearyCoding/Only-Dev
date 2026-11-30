import '../datasources/device_remote_data_source.dart';
import '../models/models.dart';

abstract class DeviceRepository {
  Future<DeviceModel> registerDevice({
    required String deviceId,
    required String fcmToken,
    required String platform,
    String? deviceName,
    String? appVersion,
  });

  Future<List<DeviceModel>> getMyDevices();

  Future<void> unregisterDevice(String deviceId);
}

class DeviceRepositoryImpl implements DeviceRepository {
  final DeviceRemoteDataSource _remoteDataSource;

  DeviceRepositoryImpl(this._remoteDataSource);

  @override
  Future<DeviceModel> registerDevice({
    required String deviceId,
    required String fcmToken,
    required String platform,
    String? deviceName,
    String? appVersion,
  }) {
    return _remoteDataSource.registerDevice(
      deviceId: deviceId,
      fcmToken: fcmToken,
      platform: platform,
      deviceName: deviceName,
      appVersion: appVersion,
    );
  }

  @override
  Future<List<DeviceModel>> getMyDevices() {
    return _remoteDataSource.getMyDevices();
  }

  @override
  Future<void> unregisterDevice(String deviceId) {
    return _remoteDataSource.unregisterDevice(deviceId);
  }
}
