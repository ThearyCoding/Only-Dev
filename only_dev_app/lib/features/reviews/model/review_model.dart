class ReviewModel {
  final String id;
  final int rating;
  final String comment;
  final String userName;
  final String userAvatarUrl;
  final String? createdAt;

  const ReviewModel({
    required this.id,
    required this.rating,
    required this.comment,
    required this.userName,
    this.userAvatarUrl = '',
    this.createdAt,
  });

  factory ReviewModel.fromMap(Map<String, dynamic> json) {
    final userObj = json['user_id'] ?? json['userId'];
    String uName = 'Student';
    String uAvatar = '';
    if (userObj is Map) {
      uName = (userObj['full_name'] ?? userObj['fullName'] ?? 'Student').toString();
      uAvatar = (userObj['avatar_url'] ?? userObj['avatarUrl'] ?? '').toString();
    }

    final rawRating = json['rating'];
    final parsedRating =
        rawRating is num ? rawRating.toInt() : (int.tryParse(rawRating?.toString() ?? '') ?? 5);

    return ReviewModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      rating: parsedRating.clamp(1, 5),
      comment: (json['comment'] ?? '').toString(),
      userName: uName,
      userAvatarUrl: uAvatar,
      createdAt: (json['created_at'] ?? json['createdAt'])?.toString(),
    );
  }
}
