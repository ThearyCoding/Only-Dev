import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/coupons/model/coupon_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class CouponState {
  const CouponState({
    this.validated,
    this.isLoading = false,
    this.error,
  });

  final CouponValidationModel? validated;
  final bool isLoading;
  final String? error;

  CouponState copyWith({
    CouponValidationModel? validated,
    bool? isLoading,
    String? error,
    bool clearValidated = false,
    bool clearError = false,
  }) {
    return CouponState(
      validated: clearValidated ? null : (validated ?? this.validated),
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class CouponNotifier extends StateNotifier<CouponState> {
  CouponNotifier() : super(const CouponState());

  final DioClient _dio = inject(dioClientProvider);

  Future<CouponValidationModel?> validate({
    required String code,
    String? courseId,
  }) async {
    state = state.copyWith(
      isLoading: true,
      clearError: true,
      clearValidated: true,
    );
    try {
      final response = await _dio.post(
        ApiEndpoints.validateCoupon,
        data: {
          'code': code.trim().toUpperCase(),
          if (courseId != null && courseId.isNotEmpty) 'courseId': courseId,
        },
      );
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      if (data is Map<String, dynamic>) {
        final model = CouponValidationModel.fromMap(data);
        state = state.copyWith(validated: model, isLoading: false);
        return model;
      }
      state = state.copyWith(isLoading: false, error: 'Invalid promo code');
      return null;
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'Invalid or expired promo code',
      );
      return null;
    }
  }

  void clear() {
    state = const CouponState();
  }
}

final couponProvider =
    StateNotifierProvider.autoDispose<CouponNotifier, CouponState>(
  (ref) => CouponNotifier(),
);
