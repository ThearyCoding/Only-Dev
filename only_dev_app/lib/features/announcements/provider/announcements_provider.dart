import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/announcements/model/announcement_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class AnnouncementsState {
  const AnnouncementsState({
    this.items = const [],
    this.isLoading = false,
    this.error,
  });

  final List<AnnouncementModel> items;
  final bool isLoading;
  final String? error;

  AnnouncementsState copyWith({
    List<AnnouncementModel>? items,
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) {
    return AnnouncementsState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class AnnouncementsNotifier extends StateNotifier<AnnouncementsState> {
  AnnouncementsNotifier(this.courseId) : super(const AnnouncementsState()) {
    loadAnnouncements();
  }

  final String courseId;
  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadAnnouncements() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response =
          await _dio.get(ApiEndpoints.courseAnnouncements(courseId));
      final body = response.data;
      final rawList = body is Map<String, dynamic> ? body['data'] : body;
      final List<AnnouncementModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(AnnouncementModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(
              AnnouncementModel.fromMap(Map<String, dynamic>.from(item)),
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

final announcementsProvider = StateNotifierProvider.autoDispose
    .family<AnnouncementsNotifier, AnnouncementsState, String>(
  (ref, courseId) => AnnouncementsNotifier(courseId),
);
