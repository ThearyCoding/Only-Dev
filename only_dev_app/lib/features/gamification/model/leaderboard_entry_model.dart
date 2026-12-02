class LeaderboardEntryModel {
  const LeaderboardEntryModel({
    required this.id,
    required this.fullName,
    required this.totalLessonsCompleted,
    required this.longestStreakDays,
    required this.currentStreakDays,
    this.avatarUrl,
  });

  final String id;
  final String fullName;
  final int totalLessonsCompleted;
  final int longestStreakDays;
  final int currentStreakDays;
  final String? avatarUrl;

  factory LeaderboardEntryModel.fromMap(Map<String, dynamic> map) {
    final rawUser = map['user_id'] ?? map['userId'];
    String fullName = 'Learner';
    String? avatarUrl;
    if (rawUser is Map<String, dynamic>) {
      fullName =
          (rawUser['full_name'] ?? rawUser['fullName'] ?? 'Learner').toString();
      avatarUrl = (rawUser['avatar_url'] ?? rawUser['avatarUrl'])?.toString();
    }

    int parseInt(dynamic v) =>
        v is int ? v : (int.tryParse(v?.toString() ?? '') ?? 0);

    return LeaderboardEntryModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      fullName: fullName,
      avatarUrl: avatarUrl,
      totalLessonsCompleted: parseInt(
        map['total_lessons_completed'] ?? map['totalLessonsCompleted'],
      ),
      longestStreakDays: parseInt(
        map['longest_streak_days'] ?? map['longestStreakDays'],
      ),
      currentStreakDays: parseInt(
        map['current_streak_days'] ?? map['currentStreakDays'],
      ),
    );
  }
}
