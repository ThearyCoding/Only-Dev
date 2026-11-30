import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/data/datasources/course_remote_data_source.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/course_repository.dart';
import 'package:only_dev_app/service/local/course_cache_service.dart';

class _FakeCourseRemoteDataSource implements CourseRemoteDataSource {
  bool shouldThrow = false;
  List<CourseModel> coursesToReturn = [];
  CourseModel? detailToReturn;

  @override
  Future<List<CourseModel>> getCourses({
    int page = 1,
    int limit = 20,
    String? category,
    String? level,
    String? search,
  }) async {
    if (shouldThrow) throw Exception('Network offline');
    return coursesToReturn;
  }

  @override
  Future<CourseModel> getCourseById(String id) async {
    if (shouldThrow) throw Exception('Network offline');
    return detailToReturn!;
  }
}

class _InMemoryCourseCacheService implements CourseCacheService {
  List<CourseModel> _courses = [];
  final Map<String, CourseModel> _details = {};

  @override
  Future<void> saveCourses(List<CourseModel> courses) async {
    _courses = List.of(courses);
  }

  @override
  Future<List<CourseModel>> getCachedCourses() async => _courses;

  @override
  Future<void> saveCourseDetail(CourseModel course) async {
    _details[course.id] = course;
  }

  @override
  Future<CourseModel?> getCachedCourseDetail(String courseId) async =>
      _details[courseId];

  @override
  Future<void> clearCache() async {
    _courses = [];
    _details.clear();
  }
}

CourseModel _sampleCourse({bool withSections = false}) {
  return CourseModel(
    id: 'course-1',
    title: 'Flutter Offline Architecture',
    description: 'Course description',
    imageUrl: 'https://example.com/thumb.png',
    price: 49.99,
    categoryId: 'cat-1',
    adminId: 'admin-1',
    sections: withSections
        ? [
            Section(
              id: 'sec-1',
              courseId: 'course-1',
              title: 'Section 1',
              learningObjective: 'Learn offline caching',
              lectures: [
                Lecture(
                  id: 'lec-1',
                  sectionId: 'sec-1',
                  title: '1.1 Intro',
                  description: '## Welcome',
                  videoUrl: 'https://example.com/video.mp4',
                  thumbnailUrl: 'https://example.com/thumb.png',
                  videoDuration: 120,
                  views: 10,
                  createdAt: '2026-11-30T00:00:00Z',
                ),
              ],
            ),
          ]
        : null,
  );
}

void main() {
  group('CourseRepositoryImpl Offline Caching', () {
    late _FakeCourseRemoteDataSource remote;
    late _InMemoryCourseCacheService cache;
    late CourseRepositoryImpl repository;

    setUp(() {
      remote = _FakeCourseRemoteDataSource();
      cache = _InMemoryCourseCacheService();
      repository = CourseRepositoryImpl(remote, cache);
    });

    test('caches courses on successful fetch and falls back when offline',
        () async {
      final course = _sampleCourse();
      remote.coursesToReturn = [course];

      final onlineResult = await repository.getCourses();
      expect(onlineResult, hasLength(1));
      expect(await cache.getCachedCourses(), hasLength(1));

      remote.shouldThrow = true;
      final offlineResult = await repository.getCourses();
      expect(offlineResult, hasLength(1));
      expect(offlineResult.first.title, 'Flutter Offline Architecture');
    });

    test('caches course detail with curriculum and falls back when offline',
        () async {
      final detail = _sampleCourse(withSections: true);
      remote.detailToReturn = detail;

      final onlineDetail = await repository.getCourseById('course-1');
      expect(onlineDetail.sections, hasLength(1));
      expect(onlineDetail.sections!.first.lectures.first.title, '1.1 Intro');

      remote.shouldThrow = true;
      final offlineDetail = await repository.getCourseById('course-1');
      expect(offlineDetail.id, 'course-1');
      expect(offlineDetail.sections, hasLength(1));
      expect(offlineDetail.sections!.first.lectures.first.description,
          '## Welcome');
    });

    test('rethrows when offline and cache is empty', () async {
      remote.shouldThrow = true;
      expect(
        () => repository.getCourseById('missing-id'),
        throwsException,
      );
    });
  });
}
