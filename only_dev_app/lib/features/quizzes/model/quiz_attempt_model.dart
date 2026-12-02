class QuizAttemptModel {
  const QuizAttemptModel({
    required this.id,
    required this.scorePercent,
    required this.passed,
    this.quizTitle,
    this.courseTitle,
    this.submittedAt,
  });

  final String id;
  final double scorePercent;
  final bool passed;
  final String? quizTitle;
  final String? courseTitle;
  final String? submittedAt;

  factory QuizAttemptModel.fromMap(Map<String, dynamic> map) {
    final rawQuiz = map['quiz_id'] ?? map['quizId'];
    final rawCourse = map['course_id'] ?? map['courseId'];
    final rawScore = map['score_percent'] ?? map['scorePercent'] ?? 0;

    return QuizAttemptModel(
      id: (map['_id'] ?? map['id'] ?? '').toString(),
      scorePercent: rawScore is num
          ? rawScore.toDouble()
          : (double.tryParse(rawScore.toString()) ?? 0.0),
      passed: (map['is_passed'] ?? map['isPassed'] ?? map['passed'] ?? false) ==
          true,
      quizTitle: rawQuiz is Map ? rawQuiz['title']?.toString() : null,
      courseTitle: rawCourse is Map ? rawCourse['title']?.toString() : null,
      submittedAt: (map['submitted_at'] ?? map['submittedAt'])?.toString(),
    );
  }
}
