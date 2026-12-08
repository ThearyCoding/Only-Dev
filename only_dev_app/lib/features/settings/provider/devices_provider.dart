import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/device_repository.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/utils/app_toast_utils.dart';
import 'package:shared_preferences/shared_preferences.dart';

class DevicesState {
  final bool isLoading;
  final List<DeviceModel> devices;
  final String currentDeviceId;
  final String? revokingDeviceId;
  final String? errorMessage;

  const DevicesState({
    this.isLoading = false,
    this.devices = const [],
    this.currentDeviceId = '',
    this.revokingDeviceId,
    this.errorMessage,
  });

  DevicesState copyWith({
    bool? isLoading,
    List<DeviceModel>? devices,
    String? currentDeviceId,
    String? revokingDeviceId,
    bool clearRevoking = false,
    String? errorMessage,
    bool clearError = false,
  }) {
    return DevicesState(
      isLoading: isLoading ?? this.isLoading,
      devices: devices ?? this.devices,
      currentDeviceId: currentDeviceId ?? this.currentDeviceId,
      revokingDeviceId:
          clearRevoking ? null : (revokingDeviceId ?? this.revokingDeviceId),
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

class DevicesNotifier extends StateNotifier<DevicesState> {
  final DeviceRepository _deviceRepository;

  DevicesNotifier(this._deviceRepository) : super(const DevicesState());

  Future<void> loadDevices() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      String localDeviceId = '';
      try {
        final prefs = await SharedPreferences.getInstance();
        localDeviceId = prefs.getString('only_dev_device_id') ?? '';
      } catch (_) {}

      final devices = await _deviceRepository.getMyDevices();
      state = state.copyWith(
        isLoading: false,
        devices: devices,
        currentDeviceId: localDeviceId,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Failed to load active devices',
      );
    }
  }

  Future<void> revokeDevice(String deviceId) async {
    state = state.copyWith(revokingDeviceId: deviceId);
    try {
      await _deviceRepository.unregisterDevice(deviceId);
      final updated =
          state.devices.where((d) => d.deviceId != deviceId).toList();
      state = state.copyWith(
        devices: updated,
        clearRevoking: true,
      );
      AppToastUtils.success('Device session removed');
    } catch (e) {
      state = state.copyWith(clearRevoking: true);
      AppToastUtils.error('Could not remove device session');
    }
  }
}

final devicesProvider =
    StateNotifierProvider.autoDispose<DevicesNotifier, DevicesState>((ref) {
  return DevicesNotifier(inject(deviceRepositoryProvider));
});
