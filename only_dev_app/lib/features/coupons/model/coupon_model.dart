class CouponValidationModel {
  const CouponValidationModel({
    required this.valid,
    required this.code,
    required this.discountPercent,
    this.courseId,
  });

  final bool valid;
  final String code;
  final int discountPercent;
  final String? courseId;

  factory CouponValidationModel.fromMap(Map<String, dynamic> map) {
    final rawDiscount = map['discount_percent'] ?? map['discountPercent'] ?? 0;
    return CouponValidationModel(
      valid: (map['valid'] ?? false) == true,
      code: (map['code'] ?? '').toString(),
      discountPercent: rawDiscount is int
          ? rawDiscount
          : (int.tryParse(rawDiscount.toString()) ?? 0),
      courseId: (map['course_id'] ?? map['courseId'])?.toString(),
    );
  }
}
