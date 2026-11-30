import '../../service/api/api_endpoints.dart';
import '../../service/api/dio_client.dart';
import '../models/models.dart';

abstract class DeviceRemoteDataSource {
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

class DeviceRemoteDataSourceImpl implements DeviceRemoteDataSource {
  final DioClient _dioClient;

  DeviceRemoteDataSourceImpl(this._dioClient);

  @override
  Future<DeviceModel> registerDevice({
    required String deviceId,
    required String fcmToken,
    required String platform,
    String? deviceName,
    String? appVersion,
  }) async {
    final response = await _dioClient.post(
      ApiEndpoints.registerDevice,
      data: {
        'deviceId': deviceId,
        'fcmToken': fcmToken,
        'platform': platform,
        if (deviceName != null) 'deviceName': deviceName,
        if (appVersion != null) 'appVersion': appVersion,
      },
    );

    if (response.data != null && response.data['data'] != null) {
      return DeviceModel.fromMap(
        response.data['data'] as Map<String, dynamic>,
      );
    }
    throw Exception('Failed to register device');
  }

  @override
  Future<List<DeviceModel>> getMyDevices() async {
    final response = await _dioClient.get(ApiEndpoints.devices);
    if (response.data != null && response.data['data'] is List) {
      return (response.data['data'] as List<dynamic>)
          .map((item) => DeviceModel.fromMap(item as Map<String, dynamic>))
          .toList();
    }
    return [];
  }

  @override
  Future<void> unregisterDevice(String deviceId) async {
    await _dioClient.delete(ApiEndpoints.unregisterDevice(deviceId));
  }
}
