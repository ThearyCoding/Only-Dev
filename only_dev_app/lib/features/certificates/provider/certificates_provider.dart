import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/certificates/model/certificate_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class CertificatesState {
  const CertificatesState({
    this.items = const [],
    this.isLoading = false,
    this.isClaiming = false,
    this.error,
  });

  final List<CertificateModel> items;
  final bool isLoading;
  final bool isClaiming;
  final String? error;

  CertificatesState copyWith({
    List<CertificateModel>? items,
    bool? isLoading,
    bool? isClaiming,
    String? error,
    bool clearError = false,
  }) {
    return CertificatesState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      isClaiming: isClaiming ?? this.isClaiming,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class CertificatesNotifier extends StateNotifier<CertificatesState> {
  CertificatesNotifier() : super(const CertificatesState()) {
    loadMyCertificates();
  }

  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadMyCertificates() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response = await _dio.get(ApiEndpoints.myCertificates);
      final body = response.data;
      final rawList = (body is Map<String, dynamic> ? body['data'] : body);
      final List<CertificateModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(CertificateModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(
              CertificateModel.fromMap(Map<String, dynamic>.from(item)),
            );
          }
        }
      }
      state = state.copyWith(items: parsed, isLoading: false);
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString(),
      );
    }
  }

  Future<CertificateModel?> claimCertificate(String courseId) async {
    state = state.copyWith(isClaiming: true, clearError: true);
    try {
      final response = await _dio.post(ApiEndpoints.claimCertificate(courseId));
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      CertificateModel? claimed;
      if (data is Map<String, dynamic>) {
        claimed = CertificateModel.fromMap(data);
      } else if (data is Map) {
        claimed = CertificateModel.fromMap(Map<String, dynamic>.from(data));
      }
      await loadMyCertificates();
      state = state.copyWith(isClaiming: false);
      return claimed;
    } catch (e) {
      state = state.copyWith(
        isClaiming: false,
        error: e.toString(),
      );
      return null;
    }
  }
}

final certificatesProvider =
    StateNotifierProvider.autoDispose<CertificatesNotifier, CertificatesState>(
  (ref) => CertificatesNotifier(),
);
