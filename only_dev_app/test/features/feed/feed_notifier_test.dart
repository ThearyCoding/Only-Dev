import 'package:better_player/better_player.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/course_repository.dart';
import 'package:only_dev_app/features/feed/provider/feed_provider.dart';

import '../../helpers/mock_better_player_platform.dart';

Lecture _lecture(String id, String url) => Lecture(
      id: id,
      title: 'Lesson $id',
      description: '',
      videoUrl: url,
      sectionId: 'sec',
      thumbnailUrl: '',
      videoDuration: 60,
      views: 0,
    );

CourseModel _course(String id, List<Lecture> lectures) => CourseModel(
      id: id,
      title: 'Course $id',
      imageUrl: '',
      categoryId: 'cat',
      adminId: 'admin',
      sections: [
        Section(
          id: 'sec-$id',
          title: 'Section $id',
          learningObjective: '',
          courseId: id,
          lectures: lectures,
        ),
      ],
    );

class _FakeCourseRepository implements CourseRepository {
  _FakeCourseRepository(this.courses, {this.failingIds = const {}});

  final List<CourseModel> courses;
  final Set<String> failingIds;

  @override
  Future<List<CourseModel>> getCourses({
    int page = 1,
    int limit = 20,
    String? category,
    String? level,
    String? search,
  }) async =>
      courses;

  @override
  Future<CourseModel> getCourseById(String id) async {
    if (failingIds.contains(id)) throw Exception('boom');
    return courses.firstWhere((c) => c.id == id);
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    BetterPlayerPlatform.instance = MockBetterPlayerPlatform();
  });

  test('load interleaves lessons across courses and skips empty URLs',
      () async {
    final repo = _FakeCourseRepository([
      _course('a', [
        _lecture('a1', 'https://x/a1.mp4'),
        _lecture('a2', ''),
        _lecture('a3', 'https://x/a3.mp4'),
      ]),
      _course('b', [_lecture('b1', 'https://x/b1.mp4')]),
    ]);
    final notifier = FeedNotifier(courseRepository: repo);

    await notifier.load();

    expect(notifier.state.isLoading, isFalse);
    expect(notifier.state.errorMessage, isNull);
    expect(
      notifier.state.items.map((i) => i.lecture.id).toList(),
      ['a1', 'b1', 'a3'],
    );
    expect(notifier.state.controller?.entries.length, 3);
    notifier.dispose();
  });

  test('a failing course detail is skipped instead of failing the feed',
      () async {
    final repo = _FakeCourseRepository(
      [
        _course('a', [_lecture('a1', 'https://x/a1.mp4')]),
        _course('b', [_lecture('b1', 'https://x/b1.mp4')]),
      ],
      failingIds: {'a'},
    );
    final notifier = FeedNotifier(courseRepository: repo);

    await notifier.load();

    expect(notifier.state.items.map((i) => i.lecture.id), ['b1']);
    notifier.dispose();
  });

  test('pool keeps two videos ahead and one behind prepared', () {
    const c = FeedNotifier.poolConfiguration;
    expect(c.preloadForward, 2);
    expect(c.preloadBackward, 1);
    // Active + window must fit, or preloads would evict each other.
    expect(c.poolSize, greaterThanOrEqualTo(1 + 2 + 1));
    expect(FeedNotifier.preCacheOffsets.every((o) => o > c.preloadForward),
        isTrue);
  });

  test('togglePlay flips the paused flag', () async {
    final repo = _FakeCourseRepository([
      _course('a', [_lecture('a1', 'https://x/a1.mp4')]),
    ]);
    final notifier = FeedNotifier(courseRepository: repo);
    await notifier.load();

    await notifier.togglePlay();
    expect(notifier.state.isPaused, isTrue);
    await notifier.togglePlay();
    expect(notifier.state.isPaused, isFalse);
    notifier.dispose();
  });
}
