class NotificationPreferencesModel {
  const NotificationPreferencesModel({
    this.announcements = true,
    this.discussionReplies = true,
    this.promotions = true,
    this.quizReminders = true,
  });

  final bool announcements;
  final bool discussionReplies;
  final bool promotions;
  final bool quizReminders;

  NotificationPreferencesModel copyWith({
    bool? announcements,
    bool? discussionReplies,
    bool? promotions,
    bool? quizReminders,
  }) {
    return NotificationPreferencesModel(
      announcements: announcements ?? this.announcements,
      discussionReplies: discussionReplies ?? this.discussionReplies,
      promotions: promotions ?? this.promotions,
      quizReminders: quizReminders ?? this.quizReminders,
    );
  }

  factory NotificationPreferencesModel.fromMap(Map<String, dynamic> map) {
    return NotificationPreferencesModel(
      announcements: (map['announcements'] ?? true) == true,
      discussionReplies:
          (map['discussion_replies'] ?? map['discussionReplies'] ?? true) ==
              true,
      promotions: (map['promotions'] ?? true) == true,
      quizReminders:
          (map['quiz_reminders'] ?? map['quizReminders'] ?? true) == true,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'announcements': announcements,
      'discussion_replies': discussionReplies,
      'promotions': promotions,
      'quiz_reminders': quizReminders,
    };
  }
}
