class BadgeModel {
  const BadgeModel({
    required this.id,
    required this.title,
    required this.description,
    required this.unlocked,
  });

  final String id;
  final String title;
  final String description;
  final bool unlocked;

  factory BadgeModel.fromMap(Map<String, dynamic> map) {
    return BadgeModel(
      id: (map['id'] ?? '').toString(),
      title: (map['title'] ?? '').toString(),
      description: (map['description'] ?? '').toString(),
      unlocked: (map['unlocked'] ?? false) == true,
    );
  }
}

class LearningStreakModel {
  const LearningStreakModel({
    required this.currentStreakDays,
    required this.longestStreakDays,
    required this.totalLessonsCompleted,
    required this.badges,
    this.lastActivityDate,
  });

  final int currentStreakDays;
  final int longestStreakDays;
  final int totalLessonsCompleted;
  final List<BadgeModel> badges;
  final String? lastActivityDate;

  factory LearningStreakModel.fromMap(Map<String, dynamic> map) {
    int parseInt(dynamic v) =>
        v is int ? v : (int.tryParse(v?.toString() ?? '') ?? 0);

    final rawBadges = map['badges'];
    final List<BadgeModel> parsedBadges = [];
    if (rawBadges is List) {
      for (final item in rawBadges) {
        if (item is Map<String, dynamic>) {
          parsedBadges.add(BadgeModel.fromMap(item));
        } else if (item is Map) {
          parsedBadges.add(BadgeModel.fromMap(Map<String, dynamic>.from(item)));
        }
      }
    }

    return LearningStreakModel(
      currentStreakDays: parseInt(
        map['current_streak_days'] ?? map['currentStreakDays'],
      ),
      longestStreakDays: parseInt(
        map['longest_streak_days'] ?? map['longestStreakDays'],
      ),
      totalLessonsCompleted: parseInt(
        map['total_lessons_completed'] ?? map['totalLessonsCompleted'],
      ),
      lastActivityDate:
          (map['last_activity_date'] ?? map['lastActivityDate'])?.toString(),
      badges: parsedBadges,
    );
  }
}
