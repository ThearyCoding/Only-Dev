import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/notifications/model/notification_preferences_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class NotificationPreferencesState {
  const NotificationPreferencesState({
    this.prefs = const NotificationPreferencesModel(),
    this.isLoading = false,
    this.isSaving = false,
  });

  final NotificationPreferencesModel prefs;
  final bool isLoading;
  final bool isSaving;

  NotificationPreferencesState copyWith({
    NotificationPreferencesModel? prefs,
    bool? isLoading,
    bool? isSaving,
  }) {
    return NotificationPreferencesState(
      prefs: prefs ?? this.prefs,
      isLoading: isLoading ?? this.isLoading,
      isSaving: isSaving ?? this.isSaving,
    );
  }
}

class NotificationPreferencesNotifier
    extends StateNotifier<NotificationPreferencesState> {
  NotificationPreferencesNotifier()
      : super(const NotificationPreferencesState()) {
    loadPreferences();
  }

  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadPreferences() async {
    state = state.copyWith(isLoading: true);
    try {
      final response = await _dio.get(ApiEndpoints.notificationPreferences);
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      if (data is Map<String, dynamic>) {
        state = state.copyWith(
          prefs: NotificationPreferencesModel.fromMap(data),
          isLoading: false,
        );
        return;
      }
      state = state.copyWith(isLoading: false);
    } catch (_) {
      state = state.copyWith(isLoading: false);
    }
  }

  Future<void> updateFlag({
    bool? announcements,
    bool? discussionReplies,
    bool? promotions,
    bool? quizReminders,
  }) async {
    final next = state.prefs.copyWith(
      announcements: announcements,
      discussionReplies: discussionReplies,
      promotions: promotions,
      quizReminders: quizReminders,
    );
    state = state.copyWith(prefs: next, isSaving: true);
    try {
      await _dio.patch(
        ApiEndpoints.notificationPreferences,
        data: {
          if (announcements != null) 'announcements': announcements,
          if (discussionReplies != null) 'discussionReplies': discussionReplies,
          if (promotions != null) 'promotions': promotions,
          if (quizReminders != null) 'quizReminders': quizReminders,
        },
      );
    } finally {
      state = state.copyWith(isSaving: false);
    }
  }
}

final notificationPreferencesProvider = StateNotifierProvider.autoDispose<
    NotificationPreferencesNotifier, NotificationPreferencesState>(
  (ref) => NotificationPreferencesNotifier(),
);
