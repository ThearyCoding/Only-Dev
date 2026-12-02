class BannerModel {
  final String id;
  final String title;
  final String description;
  final String imageUrl;
  final String actionType;
  final String targetId;
  final String targetUrl;
  final String? createdAt;
  final String? updatedAt;
  final String? createdBy;
  final String? updatedBy;

  BannerModel({
    required this.id,
    this.title = '',
    this.description = '',
    required this.imageUrl,
    this.actionType = 'none',
    this.targetId = '',
    this.targetUrl = '',
    this.createdAt,
    this.updatedAt,
    this.createdBy,
    this.updatedBy,
  });

  factory BannerModel.fromJson(Map<String, dynamic> json) {
    final targetUrl = (json['target_url'] ?? json['targetUrl'] ?? '').toString();
    final rawAction = (json['action_type'] ?? json['actionType'] ?? '').toString();
    final actionType =
        rawAction.isNotEmpty ? rawAction : (targetUrl.isNotEmpty ? 'webview' : 'none');

    return BannerModel(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      imageUrl: (json['image_url'] ?? json['imageUrl'] ?? '').toString(),
      actionType: actionType,
      targetId: (json['target_id'] ?? json['targetId'] ?? '').toString(),
      targetUrl: targetUrl,
      createdAt: (json['created_at'] ?? json['createdAt'] ?? json['timestamp'])?.toString(),
      updatedAt: (json['updated_at'] ?? json['updatedAt'])?.toString(),
      createdBy: (json['created_by'] ?? json['createdBy'])?.toString(),
      updatedBy: (json['updated_by'] ?? json['updatedBy'])?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'description': description,
      'image_url': imageUrl,
      'action_type': actionType,
      'target_id': targetId,
      'target_url': targetUrl,
      'created_at': createdAt,
      'updated_at': updatedAt,
      'created_by': createdBy,
      'updated_by': updatedBy,
    };
  }
}
