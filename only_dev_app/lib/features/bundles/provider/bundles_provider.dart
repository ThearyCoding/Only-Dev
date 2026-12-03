import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/bundles/model/bundle_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class BundlesState {
  const BundlesState({
    this.items = const [],
    this.isLoading = false,
    this.enrollingBundleId,
    this.enrolledBundleIds = const {},
    this.searchQuery = '',
    this.error,
  });

  final List<BundleModel> items;
  final bool isLoading;
  final String? enrollingBundleId;
  final Set<String> enrolledBundleIds;
  final String searchQuery;
  final String? error;

  List<BundleModel> get filteredItems {
    final q = searchQuery.trim().toLowerCase();
    if (q.isEmpty) return items;
    return items.where((bundle) {
      if (bundle.title.toLowerCase().contains(q) ||
          bundle.description.toLowerCase().contains(q)) {
        return true;
      }
      return bundle.courses.any((c) => c.title.toLowerCase().contains(q));
    }).toList();
  }

  BundlesState copyWith({
    List<BundleModel>? items,
    bool? isLoading,
    String? enrollingBundleId,
    bool clearEnrolling = false,
    Set<String>? enrolledBundleIds,
    String? searchQuery,
    String? error,
    bool clearError = false,
  }) {
    return BundlesState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      enrollingBundleId: clearEnrolling
          ? null
          : (enrollingBundleId ?? this.enrollingBundleId),
      enrolledBundleIds: enrolledBundleIds ?? this.enrolledBundleIds,
      searchQuery: searchQuery ?? this.searchQuery,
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
      final Set<String> enrolledCourseIds = {};
      try {
        final enrollmentsRes = await _dio.get(ApiEndpoints.myCourses);
        final enrollmentsBody = enrollmentsRes.data;
        final enrollmentsRaw = enrollmentsBody is Map<String, dynamic>
            ? enrollmentsBody['data']
            : enrollmentsBody;
        if (enrollmentsRaw is List) {
          for (final item in enrollmentsRaw) {
            if (item is Map) {
              final course = item['course_id'] ?? item['courseId'];
              final cid = course is Map
                  ? (course['_id'] ?? course['id'])?.toString()
                  : course?.toString();
              if (cid != null && cid.isNotEmpty) {
                enrolledCourseIds.add(cid);
              }
            }
          }
        }
      } catch (_) {
        // Best-effort: unauthenticated users or offline mode keep empty set.
      }

      final Set<String> enrolledBundles = {
        for (final bundle in parsed)
          if (bundle.courses.isNotEmpty &&
              bundle.courses.every((c) => enrolledCourseIds.contains(c.id)))
            bundle.id,
      };

      state = state.copyWith(
        items: parsed,
        enrolledBundleIds: enrolledBundles,
        isLoading: false,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<bool> enrollBundle(String bundleId, {String? couponCode}) async {
    state = state.copyWith(enrollingBundleId: bundleId, clearError: true);
    try {
      final trimmed = couponCode?.trim().toUpperCase();
      // Create payment intent first when paid; backend returns free/test_stub/stripe.
      await _dio.post(
        ApiEndpoints.createPaymentIntent,
        data: {
          'target_type': 'bundle',
          'target_id': bundleId,
          if (trimmed != null && trimmed.isNotEmpty) 'coupon_code': trimmed,
        },
      );
      await _dio.post(
        ApiEndpoints.enrollBundle(bundleId),
        data: {
          if (trimmed != null && trimmed.isNotEmpty) 'coupon_code': trimmed,
        },
      );
      state = state.copyWith(
        clearEnrolling: true,
        enrolledBundleIds: {...state.enrolledBundleIds, bundleId},
      );
      return true;
    } catch (e) {
      state = state.copyWith(clearEnrolling: true, error: e.toString());
      return false;
    }
  }

  void setSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  Future<int?> validatePromoCode(String code) async {
    final trimmed = code.trim().toUpperCase();
    if (trimmed.isEmpty) return null;
    try {
      final response = await _dio.post(
        ApiEndpoints.validateCoupon,
        data: {'code': trimmed},
      );
      final body = response.data;
      final data = body is Map<String, dynamic> ? (body['data'] ?? body) : body;
      if (data is Map) {
        final rawDiscount =
            data['discount_percent'] ?? data['discountPercent'];
        return int.tryParse(rawDiscount?.toString() ?? '');
      }
      return null;
    } catch (_) {
      return null;
    }
  }
}

final bundlesProvider =
    StateNotifierProvider.autoDispose<BundlesNotifier, BundlesState>(
  (ref) => BundlesNotifier(),
);
