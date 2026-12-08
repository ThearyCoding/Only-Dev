import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/discussions/model/discussion_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class DiscussionsState {
  const DiscussionsState({
    this.items = const [],
    this.isLoading = false,
    this.isSubmitting = false,
    this.error,
  });

  final List<DiscussionModel> items;
  final bool isLoading;
  final bool isSubmitting;
  final String? error;

  DiscussionsState copyWith({
    List<DiscussionModel>? items,
    bool? isLoading,
    bool? isSubmitting,
    String? error,
    bool clearError = false,
  }) {
    return DiscussionsState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

typedef DiscussionsQueryParams = ({String courseId, String? lessonId});

class DiscussionsNotifier extends StateNotifier<DiscussionsState> {
  DiscussionsNotifier(this.params) : super(const DiscussionsState()) {
    loadDiscussions();
  }

  final DiscussionsQueryParams params;
  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadDiscussions() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response = await _dio.get(
        ApiEndpoints.courseDiscussions(
          params.courseId,
          lessonId: params.lessonId,
        ),
      );
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      final rawList = data is Map<String, dynamic> ? data['discussions'] : data;
      final List<DiscussionModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(DiscussionModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(
              DiscussionModel.fromMap(Map<String, dynamic>.from(item)),
            );
          }
        }
      }
      state = state.copyWith(items: parsed, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<bool> askQuestion({
    required String title,
    required String body,
  }) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      await _dio.post(
        ApiEndpoints.discussions,
        data: {
          'courseId': params.courseId,
          if (params.lessonId != null && params.lessonId!.isNotEmpty)
            'lessonId': params.lessonId,
          'title': title.trim(),
          'body': body.trim(),
        },
      );
      await loadDiscussions();
      state = state.copyWith(isSubmitting: false);
      return true;
    } catch (e) {
      state = state.copyWith(isSubmitting: false, error: e.toString());
      return false;
    }
  }

  Future<bool> addReply({
    required String discussionId,
    required String body,
  }) async {
    state = state.copyWith(isSubmitting: true, clearError: true);
    try {
      await _dio.post(
        ApiEndpoints.replyDiscussion(discussionId),
        data: {'body': body.trim()},
      );
      await loadDiscussions();
      state = state.copyWith(isSubmitting: false);
      return true;
    } catch (e) {
      state = state.copyWith(isSubmitting: false, error: e.toString());
      return false;
    }
  }

  Future<void> toggleResolved(String discussionId) async {
    try {
      await _dio.patch(ApiEndpoints.resolveDiscussion(discussionId));
      await loadDiscussions();
    } catch (e) {
      state = state.copyWith(error: e.toString());
    }
  }
}

final discussionsProvider = StateNotifierProvider.autoDispose
    .family<DiscussionsNotifier, DiscussionsState, DiscussionsQueryParams>(
  (ref, params) => DiscussionsNotifier(params),
);
