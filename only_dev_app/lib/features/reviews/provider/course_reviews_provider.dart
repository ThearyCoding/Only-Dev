import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/reviews/model/review_model.dart';
import 'package:only_dev_app/service/api/api_endpoints.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class CourseReviewsState {
  final bool isLoading;
  final bool isSubmitting;
  final int selectedRating;
  final List<ReviewModel> reviews;
  final String? errorMessage;

  const CourseReviewsState({
    this.isLoading = true,
    this.isSubmitting = false,
    this.selectedRating = 5,
    this.reviews = const [],
    this.errorMessage,
  });

  CourseReviewsState copyWith({
    bool? isLoading,
    bool? isSubmitting,
    int? selectedRating,
    List<ReviewModel>? reviews,
    String? errorMessage,
  }) {
    return CourseReviewsState(
      isLoading: isLoading ?? this.isLoading,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      selectedRating: selectedRating ?? this.selectedRating,
      reviews: reviews ?? this.reviews,
      errorMessage: errorMessage,
    );
  }
}

class CourseReviewsNotifier extends StateNotifier<CourseReviewsState> {
  final DioClient _dioClient;
  final String courseId;

  CourseReviewsNotifier({
    required DioClient dioClient,
    required this.courseId,
  })  : _dioClient = dioClient,
        super(const CourseReviewsState()) {
    loadReviews();
  }

  Future<void> loadReviews() async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final response = await _dioClient.get(ApiEndpoints.courseReviews(courseId));
      final rawList = (response.data?['data'] as List?) ?? [];
      final items = rawList
          .whereType<Map>()
          .map((item) => ReviewModel.fromMap(Map<String, dynamic>.from(item)))
          .toList();
      state = state.copyWith(isLoading: false, reviews: items);
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
    }
  }

  void setSelectedRating(int rating) {
    state = state.copyWith(selectedRating: rating.clamp(1, 5));
  }

  Future<bool> submitReview(String comment) async {
    state = state.copyWith(isSubmitting: true, errorMessage: null);
    try {
      await _dioClient.post(
        ApiEndpoints.courseReviews(courseId),
        data: {
          'rating': state.selectedRating,
          'comment': comment.trim(),
        },
      );
      await loadReviews();
      state = state.copyWith(isSubmitting: false);
      return true;
    } catch (e) {
      state = state.copyWith(isSubmitting: false, errorMessage: e.toString());
      return false;
    }
  }
}

final courseReviewsProvider = StateNotifierProvider.autoDispose
    .family<CourseReviewsNotifier, CourseReviewsState, String>((ref, courseId) {
  return CourseReviewsNotifier(
    dioClient: inject(dioClientProvider),
    courseId: courseId,
  );
});
