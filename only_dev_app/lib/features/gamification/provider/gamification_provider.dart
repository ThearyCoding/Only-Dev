import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/gamification/model/learning_streak_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class GamificationState {
  const GamificationState({
    this.profile,
    this.isLoading = false,
  });

  final LearningStreakModel? profile;
  final bool isLoading;

  GamificationState copyWith({
    LearningStreakModel? profile,
    bool? isLoading,
  }) {
    return GamificationState(
      profile: profile ?? this.profile,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class GamificationNotifier extends StateNotifier<GamificationState> {
  GamificationNotifier() : super(const GamificationState()) {
    loadProfile();
  }

  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadProfile() async {
    state = state.copyWith(isLoading: true);
    try {
      final response = await _dio.get(ApiEndpoints.myGamification);
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      if (data is Map<String, dynamic>) {
        state = state.copyWith(
          profile: LearningStreakModel.fromMap(data),
          isLoading: false,
        );
        return;
      }
      state = state.copyWith(isLoading: false);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }
}

final gamificationProvider =
    StateNotifierProvider.autoDispose<GamificationNotifier, GamificationState>(
  (ref) => GamificationNotifier(),
);
