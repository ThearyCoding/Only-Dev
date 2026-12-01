import 'package:better_player/better_player.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/feed_repository.dart';
import 'package:only_dev_app/features/feed/model/feed_item.dart';
import 'package:only_dev_app/features/feed/provider/feed_provider.dart';

import '../../helpers/mock_better_player_platform.dart';

Map<String, dynamic> _itemMap(String course, String lecture) => {
      'id': '${course}_$lecture',
      'lecture_id': lecture,
      'section_id': 'sec-$course',
      'title': 'Lesson $lecture',
      'section_title': 'Section $course',
      'video_url': 'https://cdn/$lecture.mp4',
      'poster_url': 'https://cdn/$lecture.jpg',
      'blur_hash': 'LHASH',
      'duration_seconds': 42,
      'views': 7,
      'course': {
        'id': course,
        'title': 'Course $course',
        'thumbnail_url': 'https://cdn/$course.jpg',
        'category_id': 'cat',
        'is_enrolled': course == 'b',
        'instructor': {'id': 'u1', 'full_name': 'Jane Doe', 'avatar_url': ''},
      },
    };

FeedItem _item(String course, String lecture) =>
    FeedItem.fromMap(_itemMap(course, lecture));

/// Serves [all] in pages of the requested size; cursor = offset.
class _FakeFeedRepository implements FeedRepository {
  _FakeFeedRepository(this.all);

  final List<FeedItem> all;
  final List<String?> cursors = [];
  bool fail = false;

  @override
  Future<FeedPage> getFeed({String? cursor, int limit = 10}) async {
    cursors.add(cursor);
    if (fail) throw Exception('offline');
    final offset = int.tryParse(cursor ?? '') ?? 0;
    final end = (offset + limit).clamp(0, all.length);
    return FeedPage(
      items: all.sublist(offset, end),
      nextCursor: end < all.length ? '$end' : null,
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    BetterPlayerPlatform.instance = MockBetterPlayerPlatform();
  });

  final prefetched = <String>[];
  Future<void> fakePrefetch(String url) async => prefetched.add(url);

  FeedNotifier notifierFor(FeedRepository repo) => FeedNotifier(
        feedRepository: repo,
        prefetchPoster: fakePrefetch,
      );

  setUp(prefetched.clear);

  test('FeedItem.fromMap parses snake_case and camelCase', () {
    final item = _item('a', 'a1');
    expect(item.id, 'a_a1');
    expect(item.lecture.videoUrl, 'https://cdn/a1.mp4');
    expect(item.lecture.videoDuration, 42);
    expect(item.posterUrl, 'https://cdn/a1.jpg');
    expect(item.blurHash, 'LHASH');
    expect(item.sectionTitle, 'Section a');
    expect(item.course.id, 'a');
    expect(item.course.categoryId, 'cat');
    expect(item.course.instructor?.fullName, 'Jane Doe');

    final camel = FeedItem.fromMap({
      'lectureId': 'x1',
      'videoUrl': 'https://cdn/x1.mp4',
      'posterUrl': '',
      'sectionTitle': 'S',
      'course': {
        'id': 'x',
        'thumbnailUrl': 'https://cdn/x.jpg',
        'isEnrolled': true
      },
    });
    expect(camel.id, 'x_x1');
    expect(camel.posterUrl, 'https://cdn/x.jpg',
        reason: 'falls back to course image');
    expect(camel.course.isEnrolled, isTrue);
  });

  test('FeedPage.fromMap drops items without a video url', () {
    final page = FeedPage.fromMap({
      'items': [
        _itemMap('a', 'a1'),
        {..._itemMap('a', 'a2'), 'video_url': ''},
      ],
      'next_cursor': '10',
    });
    expect(page.items.map((i) => i.lecture.id), ['a1']);
    expect(page.nextCursor, '10');
  });

  test('load makes exactly one request and prefetches the first posters',
      () async {
    final repo = _FakeFeedRepository([
      for (var i = 0; i < 12; i++) _item('c$i', 'l$i'),
    ]);
    final notifier = notifierFor(repo);

    await notifier.load();

    expect(repo.cursors, [null]);
    expect(notifier.state.isLoading, isFalse);
    expect(notifier.state.items.length, FeedNotifier.pageSize);
    expect(notifier.state.controller?.entries.length, FeedNotifier.pageSize);
    expect(prefetched, [
      for (var i = 0; i < FeedNotifier.posterPrefetchAhead; i++)
        'https://cdn/l$i.jpg',
    ]);
    notifier.dispose();
  });

  test('loadMore appends the next page to the playing feed', () async {
    final repo = _FakeFeedRepository([
      for (var i = 0; i < 15; i++) _item('c$i', 'l$i'),
    ]);
    final notifier = notifierFor(repo);
    await notifier.load();
    final controller = notifier.state.controller!;

    await notifier.loadMore();

    expect(repo.cursors, [null, '10']);
    expect(notifier.state.items.length, 15);
    expect(controller.entries.length, 15);
    expect(identical(notifier.state.controller, controller), isTrue,
        reason: 'no new controller, so playback is not reset');
    expect(controller.entries.map((e) => e.id).toSet().length, 15);
    notifier.dispose();
  });

  test('the feed wraps around with unique ids when the server runs out',
      () async {
    final repo = _FakeFeedRepository([_item('a', 'a1'), _item('b', 'b1')]);
    final notifier = notifierFor(repo);

    // A first page this small triggers loadMore right away.
    await notifier.load();
    await pumpEventQueue();

    expect(repo.cursors, [null, null]);
    expect(notifier.state.items.map((i) => i.id),
        ['a_a1', 'b_b1', 'a_a1~1', 'b_b1~1']);
    expect(notifier.state.controller?.entries.length, 4);
    notifier.dispose();
  });

  test('a failing first load shows an error; a failing loadMore keeps items',
      () async {
    final repo = _FakeFeedRepository([
      for (var i = 0; i < 12; i++) _item('c$i', 'l$i'),
    ])
      ..fail = true;
    final notifier = notifierFor(repo);

    await notifier.load();
    expect(notifier.state.errorMessage, isNotNull);
    expect(notifier.state.controller, isNull);

    repo.fail = false;
    await notifier.refresh();
    expect(notifier.state.errorMessage, isNull);

    repo.fail = true;
    await notifier.loadMore();
    expect(notifier.state.items.length, FeedNotifier.pageSize);
    notifier.dispose();
  });

  test('HLS items stream without the file cache; MP4 items use it', () async {
    final hls = FeedItem.fromMap({
      ..._itemMap('h', 'h1'),
      'video_url': 'https://cdn/videos/h1/hls/abc/master.m3u8',
    });
    final notifier = notifierFor(_FakeFeedRepository([hls, _item('a', 'a1')]));
    await notifier.load();

    final sources = notifier.state.controller!.entries
        .take(2)
        .map((e) => e.dataSource)
        .toList();
    expect(sources[0].videoFormat, VideoFormat.hls);
    expect(sources[0].cacheConfiguration?.useCache, isFalse);
    expect(sources[1].videoFormat, isNull);
    expect(sources[1].cacheConfiguration?.useCache, isTrue);
    expect(FeedNotifier.isHlsUrl('https://cdn/x/master.m3u8?sig=1'), isTrue);
    expect(FeedNotifier.isHlsUrl('https://cdn/x/fast.mp4'), isFalse);
    notifier.dispose();
  });

  test('Lecture.fromMap prefers the processed HLS url over the raw upload', () {
    final both = Lecture.fromMap({
      'id': 'l1',
      'video': {
        'raw_url': 'https://cdn/raw.mp4',
        'hls_url': 'https://cdn/hls/master.m3u8',
      },
    });
    expect(both.videoUrl, 'https://cdn/hls/master.m3u8');
    final rawOnly = Lecture.fromMap({
      'id': 'l2',
      'video': {'rawUrl': 'https://cdn/raw.mp4'},
    });
    expect(rawOnly.videoUrl, 'https://cdn/raw.mp4');
  });

  test('pool keeps two videos ahead and one behind prepared', () {
    const c = FeedNotifier.poolConfiguration;
    expect(c.preloadForward, 2);
    expect(c.preloadBackward, 1);
    // Active + window must fit, or preloads would evict each other.
    expect(c.poolSize, greaterThanOrEqualTo(1 + 2 + 1));
    expect(
      FeedNotifier.preCacheOffsets.every((o) => o > c.preloadForward),
      isTrue,
    );
  });

  test('togglePlay flips the paused flag', () async {
    final notifier = notifierFor(_FakeFeedRepository([_item('a', 'a1')]));
    await notifier.load();

    await notifier.togglePlay();
    expect(notifier.state.isPaused, isTrue);
    await notifier.togglePlay();
    expect(notifier.state.isPaused, isFalse);
    notifier.dispose();
  });
}
