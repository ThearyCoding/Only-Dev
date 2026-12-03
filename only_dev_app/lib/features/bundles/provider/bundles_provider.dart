import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/bundles/model/bundle_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class BundlesState {
  const BundlesState({
    this.items = const [],
    this.isLoading = false,
    this.error,
  });

  final List<BundleModel> items;
  final bool isLoading;
  final String? error;

  BundlesState copyWith({
    List<BundleModel>? items,
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) {
    return BundlesState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class BundlesNotifier extends StateNotifier<BundlesState> {
  BundlesNotifier() : super(const BundlesState()) {
    loadBundles();
  }

  final DioClient _dio = locator<DioClient>();

  Future<void> loadBundles() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response = await _dio.get(ApiEndpoints.bundles);
      final body = response.data;
      final rawList = body is Map<String, dynamic> ? body['data'] : body;
      final List<BundleModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(BundleModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(BundleModel.fromMap(Map<String, dynamic>.from(item)));
          }
        }
      }
      state = state.copyWith(items: parsed, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}

final bundlesProvider =
    StateNotifierProvider.autoDispose<BundlesNotifier, BundlesState>(
  (ref) => BundlesNotifier(),
);
