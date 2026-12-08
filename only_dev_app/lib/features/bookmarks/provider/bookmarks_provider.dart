import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/bookmarks/model/bookmark_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class BookmarksState {
  const BookmarksState({
    this.items = const [],
    this.isLoading = false,
    this.error,
  });

  final List<BookmarkModel> items;
  final bool isLoading;
  final String? error;

  bool isSaved(String courseId) => items.any((b) => b.courseId == courseId);

  BookmarksState copyWith({
    List<BookmarkModel>? items,
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) {
    return BookmarksState(
      items: items ?? this.items,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class BookmarksNotifier extends StateNotifier<BookmarksState> {
  BookmarksNotifier() : super(const BookmarksState()) {
    loadBookmarks();
  }

  final DioClient _dio = inject(dioClientProvider);

  Future<void> loadBookmarks() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final response = await _dio.get(ApiEndpoints.myBookmarks);
      final body = response.data;
      final rawList = body is Map<String, dynamic> ? body['data'] : body;
      final List<BookmarkModel> parsed = [];
      if (rawList is List) {
        for (final item in rawList) {
          if (item is Map<String, dynamic>) {
            parsed.add(BookmarkModel.fromMap(item));
          } else if (item is Map) {
            parsed.add(BookmarkModel.fromMap(Map<String, dynamic>.from(item)));
          }
        }
      }
      state = state.copyWith(items: parsed, isLoading: false);
    } catch (e) {
      state = state.copyWith(isLoading: false, error: e.toString());
    }
  }

  Future<bool?> toggleBookmark(String courseId) async {
    try {
      final response = await _dio.post(ApiEndpoints.toggleBookmark(courseId));
      final body = response.data;
      final data = body is Map<String, dynamic> ? body['data'] : body;
      final bool bookmarked =
          data is Map ? (data['bookmarked'] == true) : false;
      await loadBookmarks();
      return bookmarked;
    } catch (e) {
      state = state.copyWith(error: e.toString());
      return null;
    }
  }
}

final bookmarksProvider =
    StateNotifierProvider.autoDispose<BookmarksNotifier, BookmarksState>(
  (ref) => BookmarksNotifier(),
);
