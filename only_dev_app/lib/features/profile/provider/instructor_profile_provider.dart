import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/profile/model/instructor_profile_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class InstructorProfileState {
  const InstructorProfileState({
    this.profile,
    this.isLoading = false,
    this.error,
  });

  final InstructorProfileModel? profile;
  final bool isLoading;
  final String? error;

  InstructorProfileState copyWith({
    InstructorProfileModel? profile,
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) {
    return InstructorProfileState(
      profile: profile ?? this.profile,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class InstructorProfileNotifier extends StateNotifier<InstructorProfileState> {
  InstructorProfileNotifier(this.instructorId)
      : super(const InstructorProfileState()) {
    loadProfile();
  }

  final String instructorId;
  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadProfile() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response =
          await _dio.get(ApiEndpoints.instructorProfile(instructorId));
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      if (data is Map<String, dynamic>) {
        state = state.copyWith(
          profile: InstructorProfileModel.fromMap(data),
          isLoading: false,
        );
        return;
      }
      state = state.copyWith(isLoading: false, error: 'Instructor not found');
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}

final instructorProfileProvider = StateNotifierProvider.autoDispose
    .family<InstructorProfileNotifier, InstructorProfileState, String>(
  (ref, instructorId) => InstructorProfileNotifier(instructorId),
);
