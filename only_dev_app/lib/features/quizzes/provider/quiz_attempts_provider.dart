import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/quizzes/model/quiz_attempt_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class QuizAttemptsState {
  const QuizAttemptsState({
    this.items = const [],
    this.isLoading = false,
    this.error,
  });

  final List<QuizAttemptModel> items;
  final bool isLoading;
  final String? error;

  QuizAttemptsState copyWith({
    List<QuizAttemptModel>? items,
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) {
    return QuizAttemptsState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class QuizAttemptsNotifier extends StateNotifier<QuizAttemptsState> {
  QuizAttemptsNotifier() : super(const QuizAttemptsState()) {
    loadMyAttempts();
  }

  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadMyAttempts() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response = await _dio.get(ApiEndpoints.myQuizAttempts);
      final body = response.data;
      final rawList = body is Map<String, dynamic> ? body['data'] : body;
      final List<QuizAttemptModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(QuizAttemptModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(
              QuizAttemptModel.fromMap(Map<String, dynamic>.from(item)),
            );
          }
        }
      }
      state = state.copyWith(items: parsed, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }
}

final quizAttemptsProvider =
    StateNotifierProvider.autoDispose<QuizAttemptsNotifier, QuizAttemptsState>(
  (ref) => QuizAttemptsNotifier(),
);
