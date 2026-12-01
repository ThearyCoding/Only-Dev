import 'package:only_dev_app/data/models/models.dart';

/// One video in the TikTok-style feed: a lecture plus the course it belongs to.
class FeedItem {
  /// Unique within the feed (`<courseId>_<lectureId>`, plus `~<round>` when
  /// the feed wraps around and shows a lesson again).
  final String id;
  final Lecture lecture;
  final CourseModel course;
  final String sectionTitle;

  /// First frame of the video, shown until the player renders.
  final String posterUrl;
  final String blurHash;

  FeedItem({
    String? id,
    required this.lecture,
    required this.course,
    required this.sectionTitle,
    String? posterUrl,
    String? blurHash,
  })  : id = id ?? '${course.id}_${lecture.id}',
        posterUrl = posterUrl ??
            (lecture.thumbnailUrl.isNotEmpty
                ? lecture.thumbnailUrl
                : course.imageUrl),
        blurHash = blurHash ?? course.blurHash ?? '';

  /// Parses one item of `GET /feed` (snake_case, camelCase fallback).
  factory FeedItem.fromMap(Map<String, dynamic> map) {
    final courseMap = (map['course'] as Map?)?.cast<String, dynamic>() ??
        const <String, dynamic>{};
    final course = CourseModel.fromMap(courseMap);
    final lectureId = (map['lecture_id'] ?? map['lectureId'] ?? '').toString();
    final poster = (map['poster_url'] ?? map['posterUrl'] ?? '').toString();
    final duration = map['duration_seconds'] ?? map['durationSeconds'];
    final views = map['views'];
    final lecture = Lecture(
      id: lectureId,
      title: (map['title'] ?? '').toString(),
      description: (map['description'] ?? '').toString(),
      videoUrl: (map['video_url'] ?? map['videoUrl'] ?? '').toString(),
      sectionId: (map['section_id'] ?? map['sectionId'] ?? '').toString(),
      thumbnailUrl: poster,
      videoDuration: duration is num
          ? duration.toInt()
          : int.tryParse('${duration ?? ''}') ?? 0,
      views: views is num ? views : num.tryParse('${views ?? ''}') ?? 0,
    );
    final id = (map['id'] ?? '').toString();
    return FeedItem(
      id: id.isNotEmpty ? id : null,
      lecture: lecture,
      course: course,
      sectionTitle:
          (map['section_title'] ?? map['sectionTitle'] ?? '').toString(),
      posterUrl: poster.isNotEmpty ? poster : null,
      blurHash: (map['blur_hash'] ?? map['blurHash'])?.toString(),
    );
  }

  /// Same lesson shown again after the feed wrapped around.
  FeedItem repeated(int round) => FeedItem(
        id: '${id.split('~').first}~$round',
        lecture: lecture,
        course: course,
        sectionTitle: sectionTitle,
        posterUrl: posterUrl,
        blurHash: blurHash,
      );
}

/// One page of `GET /feed`.
class FeedPage {
  final List<FeedItem> items;

  /// `null` when this was the last page.
  final String? nextCursor;

  const FeedPage({required this.items, this.nextCursor});

  factory FeedPage.fromMap(Map<String, dynamic> map) {
    final raw = map['items'] as List? ?? const [];
    final cursor = map['next_cursor'] ?? map['nextCursor'];
    return FeedPage(
      items: raw
          .whereType<Map>()
          .map((e) => FeedItem.fromMap(e.cast<String, dynamic>()))
          .where((i) => i.lecture.videoUrl.isNotEmpty)
          .toList(),
      nextCursor: cursor?.toString(),
    );
  }
}
