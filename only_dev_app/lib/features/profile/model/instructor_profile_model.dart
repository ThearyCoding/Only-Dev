class InstructorCourseItem {
  const InstructorCourseItem({
    required this.id,
    required this.title,
    this.thumbnailUrl,
    this.level,
    this.price,
    this.categoryId,
    this.enrollmentCounts = 0,
  });

  final String id;
  final String title;
  final String? thumbnailUrl;
  final String? level;
  final double? price;
  final String? categoryId;
  final int enrollmentCounts;

  factory InstructorCourseItem.fromMap(Map<String, dynamic> map) {
    final rawPrice = map['price'];
    final rawCount = map['enrollment_counts'] ?? map['enrollmentCounts'] ?? 0;
    return InstructorCourseItem(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      title: (map['title'] ?? '').toString(),
      thumbnailUrl:
          (map['thumbnail_url'] ?? map['thumbnailUrl'])?.toString(),
      level: map['level']?.toString(),
      price: rawPrice is num
          ? rawPrice.toDouble()
          : double.tryParse(rawPrice?.toString() ?? ''),
      categoryId: (map['category_id'] ?? map['categoryId'])?.toString(),
      enrollmentCounts:
          rawCount is int ? rawCount : (int.tryParse(rawCount.toString()) ?? 0),
    );
  }
}

class InstructorProfileModel {
  const InstructorProfileModel({
    required this.id,
    required this.fullName,
    this.headline,
    this.bio,
    this.avatarUrl,
    this.totalCourses = 0,
    this.totalStudents = 0,
    this.courses = const [],
  });

  final String id;
  final String fullName;
  final String? headline;
  final String? bio;
  final String? avatarUrl;
  final int totalCourses;
  final int totalStudents;
  final List<InstructorCourseItem> courses;

  factory InstructorProfileModel.fromMap(Map<String, dynamic> map) {
    final inst = map['instructor'] is Map<String, dynamic>
        ? map['instructor'] as Map<String, dynamic>
        : <String, dynamic>{};
    final stats = map['stats'] is Map<String, dynamic>
        ? map['stats'] as Map<String, dynamic>
        : <String, dynamic>{};
    final rawCourses = map['courses'];

    int parseInt(dynamic v) =>
        v is int ? v : (int.tryParse(v?.toString() ?? '') ?? 0);

    final List<InstructorCourseItem> parsedCourses = [];
    if (rawCourses is List) {
      for (final item in rawCourses) {
        if (item is Map<String, dynamic>) {
          parsedCourses.add(InstructorCourseItem.fromMap(item));
        } else if (item is Map) {
          parsedCourses.add(
            InstructorCourseItem.fromMap(Map<String, dynamic>.from(item)),
          );
        }
      }
    }

    return InstructorProfileModel(
      id: (inst['_id'] ?? inst['id'] ?? '').toString(),
      fullName: (inst['full_name'] ?? inst['fullName'] ?? 'Instructor')
          .toString(),
      headline: inst['headline']?.toString(),
      bio: inst['bio']?.toString(),
      avatarUrl: (inst['avatar_url'] ?? inst['avatarUrl'])?.toString(),
      totalCourses:
          parseInt(stats['total_courses'] ?? stats['totalCourses']),
      totalStudents:
          parseInt(stats['total_students'] ?? stats['totalStudents']),
      courses: parsedCourses,
    );
  }
}
