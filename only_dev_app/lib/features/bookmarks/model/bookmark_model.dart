class BookmarkModel {
  const BookmarkModel({
    required this.id,
    required this.courseId,
    this.courseTitle,
    this.courseThumbnail,
    this.courseLevel,
    this.coursePrice,
    this.createdAt,
  });

  final String id;
  final String courseId;
  final String? courseTitle;
  final String? courseThumbnail;
  final String? courseLevel;
  final double? coursePrice;
  final String? createdAt;

  factory BookmarkModel.fromMap(Map<String, dynamic> map) {
    final rawCourse = map['course_id'] ?? map['courseId'];
    String parsedCourseId = '';
    String? title;
    String? thumbnail;
    String? level;
    double? price;

    if (rawCourse is Map<String, dynamic>) {
      parsedCourseId = (rawCourse['_id'] ?? rawCourse['id'] ?? '').toString();
      title = rawCourse['title']?.toString();
      thumbnail =
          (rawCourse['thumbnail_url'] ?? rawCourse['thumbnailUrl'])?.toString();
      level = rawCourse['level']?.toString();
      final rawPrice = rawCourse['price'];
      if (rawPrice is num) {
        price = rawPrice.toDouble();
      } else if (rawPrice != null) {
        price = double.tryParse(rawPrice.toString());
      }
    } else if (rawCourse != null) {
      parsedCourseId = rawCourse.toString();
    }

    return BookmarkModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      courseId: parsedCourseId,
      courseTitle: title,
      courseThumbnail: thumbnail,
      courseLevel: level,
      coursePrice: price,
      createdAt: (map['created_at'] ?? map['createdAt'])?.toString(),
    );
  }
}
