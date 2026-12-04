import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/utils/auth_guard_utils.dart';

class CourseQuizTabWidget extends ConsumerWidget {
  final CourseContentParams params;
  final String title;

  const CourseQuizTabWidget({
    super.key,
    required this.params,
    required this.title,
  });

  String _resolveScopeLabel(Map<String, dynamic> quiz) {
    final rawScope = (quiz['scope'] ?? '').toString().toLowerCase();
    if (rawScope == 'lesson' ||
        (quiz['lesson_id'] ?? quiz['lessonId']) != null) {
      return 'Lesson Quiz';
    }
    if (rawScope == 'section' ||
        (quiz['section_id'] ?? quiz['sectionId']) != null) {
      return 'Section Quiz';
    }
    return 'Course Quiz';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(courseContentNotifierProvider(params));
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (state.loadingQuestions) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    if (state.quizzes.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.quiz_outlined,
              size: 48,
              color: isDark ? Colors.white38 : Colors.grey.shade400,
            ),
            const SizedBox(height: 12),
            Text(
              'No quizzes available for this course.',
              style: TextStyle(
                color: isDark ? Colors.white60 : Colors.black54,
                fontSize: 14,
              ),
            ),
          ],
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      itemCount: state.quizzes.length,
      separatorBuilder: (_, __) => const SizedBox(height: 14),
      itemBuilder: (context, index) {
        final quiz = state.quizzes[index];
        final quizId = (quiz['_id'] ?? quiz['id'] ?? '').toString();
        final quizTitle = (quiz['title'] ?? title).toString();
        final questions = quiz['questions'] as List? ?? [];
        final passingScore =
            quiz['passing_score_percent'] ?? quiz['passingScorePercent'] ?? 70;
        final timeLimit =
            quiz['time_limit_minutes'] ?? quiz['timeLimitMinutes'] ?? 0;
        final scopeLabel = _resolveScopeLabel(quiz);

        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: isDark ? Colors.grey.shade900 : Colors.grey.shade50,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isDark ? Colors.white12 : Colors.grey.shade200,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      quizTitle,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: isDark ? Colors.white : Colors.black87,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.green.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      scopeLabel,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: Colors.green,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              _buildInfoRow(
                'Questions',
                '${questions.length} Questions',
                isDark,
              ),
              const SizedBox(height: 6),
              _buildInfoRow(
                'Passing Score',
                '$passingScore%',
                isDark,
              ),
              const SizedBox(height: 6),
              _buildInfoRow(
                'Time Limit',
                timeLimit is num && timeLimit > 0
                    ? '$timeLimit min'
                    : 'Untimed',
                isDark,
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: questions.isEmpty
                      ? null
                      : () async {
                          if (!AuthGuard.isAuthenticated()) {
                            final loggedIn = await AuthGuard.requireAuth(
                              context,
                              title: 'Sign In to Start Quiz',
                              message:
                                  'Please sign in to take quizzes and save your scores.',
                            );
                            if (!loggedIn || !context.mounted) return;
                          }

                          if (params.courseId.isNotEmpty) {
                            context.push(
                              RoutesPath.quizscreen,
                              extra: {
                                'categoryId': params.categoryId,
                                'title': quizTitle,
                                'courseId': params.courseId,
                                'quizId': quizId,
                              },
                            );
                          }
                        },
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    backgroundColor: Colors.green,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                    elevation: 0,
                  ),
                  child: const Text(
                    'Start Quiz',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildInfoRow(String label, String value, bool isDark) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            color: isDark ? Colors.white70 : Colors.black54,
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: isDark ? Colors.white : Colors.black87,
          ),
        ),
      ],
    );
  }
}
