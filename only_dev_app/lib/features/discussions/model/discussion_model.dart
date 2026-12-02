class DiscussionReplyModel {
  const DiscussionReplyModel({
    required this.id,
    required this.body,
    required this.isInstructorReply,
    this.authorName,
    this.authorAvatar,
    this.createdAt,
  });

  final String id;
  final String body;
  final bool isInstructorReply;
  final String? authorName;
  final String? authorAvatar;
  final String? createdAt;

  factory DiscussionReplyModel.fromMap(Map<String, dynamic> map) {
    final rawUser = map['user_id'] ?? map['userId'];
    String? authorName;
    String? authorAvatar;
    if (rawUser is Map<String, dynamic>) {
      authorName = (rawUser['full_name'] ?? rawUser['fullName'])?.toString();
      authorAvatar =
          (rawUser['avatar_url'] ?? rawUser['avatarUrl'])?.toString();
    }

    return DiscussionReplyModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      body: (map['body'] ?? '').toString(),
      isInstructorReply:
          (map['is_instructor_reply'] ?? map['isInstructorReply'] ?? false) ==
              true,
      authorName: authorName,
      authorAvatar: authorAvatar,
      createdAt: (map['created_at'] ?? map['createdAt'])?.toString(),
    );
  }
}

class DiscussionModel {
  const DiscussionModel({
    required this.id,
    required this.title,
    required this.body,
    required this.isResolved,
    required this.isPinned,
    required this.replies,
    this.authorId,
    this.authorName,
    this.authorAvatar,
    this.createdAt,
  });

  final String id;
  final String title;
  final String body;
  final bool isResolved;
  final bool isPinned;
  final List<DiscussionReplyModel> replies;
  final String? authorId;
  final String? authorName;
  final String? authorAvatar;
  final String? createdAt;

  factory DiscussionModel.fromMap(Map<String, dynamic> map) {
    final rawUser = map['user_id'] ?? map['userId'];
    String? authorId;
    String? authorName;
    String? authorAvatar;
    if (rawUser is Map<String, dynamic>) {
      authorId = (rawUser['_id'] ?? rawUser['id'])?.toString();
      authorName = (rawUser['full_name'] ?? rawUser['fullName'])?.toString();
      authorAvatar =
          (rawUser['avatar_url'] ?? rawUser['avatarUrl'])?.toString();
    } else if (rawUser != null) {
      authorId = rawUser.toString();
    }

    final rawReplies = map['replies'];
    final List<DiscussionReplyModel> parsedReplies = [];
    if (rawReplies is List) {
      for (final item in rawReplies) {
        if (item is Map<String, dynamic>) {
          parsedReplies.add(DiscussionReplyModel.fromMap(item));
        } else if (item is Map) {
          parsedReplies.add(
            DiscussionReplyModel.fromMap(Map<String, dynamic>.from(item)),
          );
        }
      }
    }

    return DiscussionModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      title: (map['title'] ?? '').toString(),
      body: (map['body'] ?? '').toString(),
      isResolved: (map['is_resolved'] ?? map['isResolved'] ?? false) == true,
      isPinned: (map['is_pinned'] ?? map['isPinned'] ?? false) == true,
      replies: parsedReplies,
      authorId: authorId,
      authorName: authorName,
      authorAvatar: authorAvatar,
      createdAt: (map['created_at'] ?? map['createdAt'])?.toString(),
    );
  }
}
