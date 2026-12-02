import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../service/api/api_endpoints.dart';
import '../../service/api/auth_interceptor.dart';
import '../../service/api/dio_client.dart';
import '../models/models.dart';

abstract class EnrollmentRemoteDataSource {
  Future<List<EnrollmentModel>> getMyEnrollments();
  Future<bool> checkEnrollment(String courseId);
  Future<EnrollmentModel> enroll(String courseId, {String enrollmentType = 'free', String? couponCode});
  Future<void> updateProgress(String courseId, String lessonId, {int? positionSeconds, bool? markCompleted});
}

class EnrollmentRemoteDataSourceImpl implements EnrollmentRemoteDataSource {
  final DioClient _dioClient;

  EnrollmentRemoteDataSourceImpl(this._dioClient);

  @override
  Future<List<EnrollmentModel>> getMyEnrollments() async {
    final response = await _dioClient.get(ApiEndpoints.myCourses);
    if (response.data != null && response.data['data'] is List) {
      final list = response.data['data'] as List;
      return list
          .map((item) => EnrollmentModel.fromMap(item as Map<String, dynamic>))
          .toList();
    }
    return [];
  }

  @override
  Future<bool> checkEnrollment(String courseId) async {
    try {
      final response = await _dioClient.get(
        ApiEndpoints.checkEnrollment(courseId),
        options: Options(extra: {'silent': true}),
      );
      if (response.data != null && response.data['data'] != null) {
        final data = response.data['data'];
        return (data['is_enrolled'] ??
                data['isEnrolled'] ??
                data['is_registered'] ??
                data['isRegistered'] ??
                false) as bool;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  @override
  Future<EnrollmentModel> enroll(String courseId, {String enrollmentType = 'free', String? couponCode}) async {
    final response = await _dioClient.post(
      ApiEndpoints.enrollments,
      data: {
        'courseId': courseId,
        'enrollmentType': enrollmentType,
        if (couponCode != null && couponCode.trim().isNotEmpty)
          'couponCode': couponCode.trim().toUpperCase(),
      },
    );

    if (response.data != null && response.data['data'] != null) {
      return EnrollmentModel.fromMap(response.data['data'] as Map<String, dynamic>);
    }
    throw Exception('Failed to enroll in course');
  }

  @override
  Future<void> updateProgress(
    String courseId,
    String lessonId, {
    int? positionSeconds,
    bool? markCompleted,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(AuthInterceptor.tokenKey);
    if (token == null || token.isEmpty) return;

    await _dioClient.post(
      ApiEndpoints.courseProgress(courseId),
      data: {
        'lessonId': lessonId,
        if (positionSeconds != null) 'positionSeconds': positionSeconds,
        if (markCompleted != null) 'markCompleted': markCompleted,
      },
      options: Options(extra: {'silent': true}),
    );
  }
}

