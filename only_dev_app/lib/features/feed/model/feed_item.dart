import 'package:only_dev_app/data/models/models.dart';

/// One video in the TikTok-style feed: a lecture plus the course it belongs to.
class FeedItem {
  final Lecture lecture;
  final CourseModel course;
  final String sectionTitle;

  const FeedItem({
    required this.lecture,
    required this.course,
    required this.sectionTitle,
  });

  String get id => '${course.id}_${lecture.id}';
}
