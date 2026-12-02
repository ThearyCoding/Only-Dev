class AnnouncementModel {
  const AnnouncementModel({
    required this.id,
    required this.title,
    required this.body,
    required this.isPinned,
    this.authorName,
    this.authorAvatar,
    this.createdAt,
  });

  final String id;
  final String title;
  final String body;
  final bool isPinned;
  final String? authorName;
  final String? authorAvatar;
  final String? createdAt;

  factory AnnouncementModel.fromMap(Map<String, dynamic> map) {
    final rawAuthor = map['author_id'] ?? map['authorId'];
    String? authorName;
    String? authorAvatar;
    if (rawAuthor is Map<String, dynamic>) {
      authorName = (rawAuthor['full_name'] ?? rawAuthor['fullName'])?.toString();
      authorAvatar =
          (rawAuthor['avatar_url'] ?? rawAuthor['avatarUrl'])?.toString();
    }

    return AnnouncementModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      title: (map['title'] ?? '').toString(),
      body: (map['body'] ?? '').toString(),
      isPinned: (map['is_pinned'] ?? map['isPinned'] ?? false) == true,
      authorName: authorName,
      authorAvatar: authorAvatar,
      createdAt: (map['created_at'] ?? map['createdAt'])?.toString(),
    );
  }
}
