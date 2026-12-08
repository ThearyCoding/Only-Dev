import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/gamification/model/leaderboard_entry_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class LeaderboardState {
  const LeaderboardState({
    this.entries = const [],
    this.isLoading = false,
    this.error,
  });

  final List<LeaderboardEntryModel> entries;
  final bool isLoading;
  final String? error;

  LeaderboardState copyWith({
    List<LeaderboardEntryModel>? entries,
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) {
    return LeaderboardState(
      entries: entries ?? this.entries,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class LeaderboardNotifier extends StateNotifier<LeaderboardState> {
  LeaderboardNotifier() : super(const LeaderboardState()) {
    loadLeaderboard();
  }

  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadLeaderboard() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response = await _dio.get(ApiEndpoints.gamificationLeaderboard);
      final body = response.data;
      final rawList = body is Map<String, dynamic> ? body['data'] : body;
      final List<LeaderboardEntryModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(LeaderboardEntryModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(
              LeaderboardEntryModel.fromMap(Map<String, dynamic>.from(item)),
            );
          }
        }
      }
      state = state.copyWith(entries: parsed, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}

final leaderboardProvider =
    StateNotifierProvider.autoDispose<LeaderboardNotifier, LeaderboardState>(
  (ref) => LeaderboardNotifier(),
);
