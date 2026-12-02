class CertificateModel {
  const CertificateModel({
    required this.id,
    required this.certificateCode,
    required this.status,
    this.issuedAt,
    this.courseId,
    this.courseTitle,
    this.courseThumbnail,
    this.courseLevel,
  });

  final String id;
  final String certificateCode;
  final String status;
  final String? issuedAt;
  final String? courseId;
  final String? courseTitle;
  final String? courseThumbnail;
  final String? courseLevel;

  bool get isActive => status == 'active';

  factory CertificateModel.fromMap(Map<String, dynamic> map) {
    final rawCourse = map['course_id'] ?? map['courseId'];
    String? parsedCourseId;
    String? parsedCourseTitle;
    String? parsedCourseThumbnail;
    String? parsedCourseLevel;

    if (rawCourse is Map<String, dynamic>) {
      parsedCourseId = (rawCourse['_id'] ?? rawCourse['id'])?.toString();
      parsedCourseTitle = rawCourse['title']?.toString();
      parsedCourseThumbnail =
          (rawCourse['thumbnail_url'] ?? rawCourse['thumbnailUrl'])?.toString();
      parsedCourseLevel = rawCourse['level']?.toString();
    } else if (rawCourse != null) {
      parsedCourseId = rawCourse.toString();
    }

    return CertificateModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      certificateCode:
          (map['certificate_code'] ?? map['certificateCode'] ?? '').toString(),
      status: (map['status'] ?? 'active').toString(),
      issuedAt: (map['issued_at'] ?? map['issuedAt'])?.toString(),
      courseId: parsedCourseId,
      courseTitle: parsedCourseTitle,
      courseThumbnail: parsedCourseThumbnail,
      courseLevel: parsedCourseLevel,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      '_id': id,
      'certificate_code': certificateCode,
      'status': status,
      if (issuedAt != null) 'issued_at': issuedAt,
      if (courseId != null) 'course_id': courseId,
    };
  }
}
