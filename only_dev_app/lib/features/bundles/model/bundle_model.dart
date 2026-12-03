class BundleCourseItem {
  const BundleCourseItem({
    required this.id,
    required this.title,
    this.thumbnailUrl,
    this.level,
    this.categoryId,
  });

  final String id;
  final String title;
  final String? thumbnailUrl;
  final String? level;
  final String? categoryId;

  factory BundleCourseItem.fromMap(Map<String, dynamic> map) {
    return BundleCourseItem(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      title: (map['title'] ?? '').toString(),
      thumbnailUrl:
          (map['thumbnail_url'] ?? map['thumbnailUrl'])?.toString(),
      level: map['level']?.toString(),
      categoryId: (map['category_id'] ?? map['categoryId'])?.toString(),
    );
  }
}

class BundleModel {
  const BundleModel({
    required this.id,
    required this.title,
    required this.description,
    required this.price,
    this.discountPercent = 0,
    this.courses = const [],
  });

  final String id;
  final String title;
  final String description;
  final double price;
  final int discountPercent;
  final List<BundleCourseItem> courses;

  factory BundleModel.fromMap(Map<String, dynamic> map) {
    final rawPrice = map['price'] ?? 0;
    final rawDiscount =
        map['discount_percent'] ?? map['discountPercent'] ?? 0;
    final rawCourses = map['course_ids'] ?? map['courseIds'];
    final List<BundleCourseItem> parsedCourses = [];
    if (rawCourses is List) {
      for (final item in rawCourses) {
        if (item is Map<String, dynamic>) {
          parsedCourses.add(BundleCourseItem.fromMap(item));
        } else if (item is Map) {
          parsedCourses.add(
            BundleCourseItem.fromMap(Map<String, dynamic>.from(item)),
          );
        }
      }
    }

    return BundleModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      title: (map['title'] ?? '').toString(),
      description: (map['description'] ?? '').toString(),
      price: rawPrice is num
          ? rawPrice.toDouble()
          : (double.tryParse(rawPrice.toString()) ?? 0.0),
      discountPercent: rawDiscount is int
          ? rawDiscount
          : (int.tryParse(rawDiscount.toString()) ?? 0),
      courses: parsedCourses,
    );
  }
}
