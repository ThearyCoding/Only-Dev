import '../../service/local/course_cache_service.dart';
import '../datasources/course_remote_data_source.dart';
import '../models/models.dart';

abstract class CourseRepository {
  Future<List<CourseModel>> getCourses({
    int page = 1,
    int limit = 20,
    String? category,
    String? level,
    String? search,
  });

  Future<CourseModel> getCourseById(String id);
}

class CourseRepositoryImpl implements CourseRepository {
  final CourseRemoteDataSource _remoteDataSource;
  final CourseCacheService? _cacheService;

  CourseRepositoryImpl(
    this._remoteDataSource, [
    this._cacheService,
  ]);

  @override
  Future<List<CourseModel>> getCourses({
    int page = 1,
    int limit = 20,
    String? category,
    String? level,
    String? search,
  }) async {
    final bool isDefaultCatalog =
        page == 1 && category == null && level == null && (search == null || search.isEmpty);

    try {
      final courses = await _remoteDataSource.getCourses(
        page: page,
        limit: limit,
        category: category,
        level: level,
        search: search,
      );
      if (isDefaultCatalog && _cacheService != null && courses.isNotEmpty) {
        await _cacheService.saveCourses(courses);
      }
      return courses;
    } catch (_) {
      if (isDefaultCatalog && _cacheService != null) {
        final cached = await _cacheService.getCachedCourses();
        if (cached.isNotEmpty) {
          return cached;
        }
      }
      rethrow;
    }
  }

  @override
  Future<CourseModel> getCourseById(String id) async {
    try {
      final course = await _remoteDataSource.getCourseById(id);
      await _cacheService?.saveCourseDetail(course);
      return course;
    } catch (_) {
      final cached = await _cacheService?.getCachedCourseDetail(id);
      if (cached != null) {
        return cached;
      }
      rethrow;
    }
  }
}

