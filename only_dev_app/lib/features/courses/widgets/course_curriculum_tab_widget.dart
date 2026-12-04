import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/model/lecture_model.dart';
import 'package:only_dev_app/model/section_model.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/utils/auth_guard_utils.dart';
import 'package:only_dev_app/utils/time_utils.dart';

class CourseCurriculumTabWidget extends ConsumerWidget {
  final CourseContentParams params;

  const CourseCurriculumTabWidget({
    super.key,
    required this.params,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(courseContentNotifierProvider(params));
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (state.isLoading) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    if (state.sections.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.video_library_outlined,
              size: 48,
              color: isDark ? Colors.white38 : Colors.grey.shade400,
            ),
            const SizedBox(height: 12),
            Text(
              'No sections or lessons available.',
              style: TextStyle(
                color: isDark ? Colors.white60 : Colors.black54,
                fontSize: 14,
              ),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      key: PageStorageKey('curriculum-list-${params.courseId}'),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      itemCount: state.sections.length,
      itemBuilder: (context, sectionIndex) {
        final section = state.sections[sectionIndex];
        final isCurrentSection = state.selectedSectionIndex == sectionIndex;

        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          elevation: 0,
          clipBehavior: Clip.antiAlias,
          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: BorderSide(
              color: isCurrentSection
                  ? Theme.of(context).colorScheme.primary.withValues(alpha: 0.45)
                  : (isDark ? Colors.white10 : Colors.grey.shade200),
            ),
          ),
          child: Theme(
            data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
            child: ExpansionTile(
              key: PageStorageKey('section-${params.courseId}-$sectionIndex'),
              initiallyExpanded: isCurrentSection || sectionIndex == 0,
              title: Text(
                section.title,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: isDark ? Colors.white : Colors.black87,
                ),
              ),
              subtitle: Text(
                '${section.lectures.length} lessons',
                style: TextStyle(
                  fontSize: 12,
                  color: isDark ? Colors.white54 : Colors.grey.shade600,
                ),
              ),
              children: section.lectures.map((lecture) {
                return _buildLectureTile(context, ref, section, lecture, state, isDark);
              }).toList(),
            ),
          ),
        );
      },
    );
  }

  Widget _buildLectureTile(
    BuildContext context,
    WidgetRef ref,
    Section section,
    Lecture lecture,
    CourseContentState state,
    bool isDark,
  ) {
    final isSelected = state.selectedLectureId == lecture.id;
    final primaryColor = Theme.of(context).colorScheme.primary;

    return Container(
      decoration: BoxDecoration(
        color: isSelected
            ? primaryColor.withValues(alpha: 0.12)
            : Colors.transparent,
        border: Border(
          left: BorderSide(
            color: isSelected ? primaryColor : Colors.transparent,
            width: 3.5,
          ),
        ),
      ),
      child: ListTile(
        dense: true,
        leading: Icon(
          lecture.type == 'quiz'
              ? Icons.quiz_outlined
              : isSelected
                  ? Icons.play_circle_fill
                  : (lecture.videoUrl.isNotEmpty
                      ? Icons.play_circle_outline
                      : Icons.article_outlined),
          color: lecture.type == 'quiz'
              ? Colors.amber.shade700
              : isSelected
                  ? primaryColor
                  : (isDark ? Colors.white60 : Colors.black54),
          size: 22,
        ),
        title: Text(
          lecture.title,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 13,
            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
            color: isSelected
                ? primaryColor
                : (isDark ? Colors.white : Colors.black87),
          ),
        ),
        subtitle: lecture.videoDuration > 0
            ? Text(
                TimeUtils.formatDuration(lecture.videoDuration),
                style: TextStyle(
                  fontSize: 11,
                  color: isDark ? Colors.white54 : Colors.grey.shade600,
                ),
              )
            : null,
        onTap: lecture.type == 'quiz'
            ? () async {
                if (!AuthGuard.isAuthenticated()) {
                  final loggedIn = await AuthGuard.requireAuth(
                    context,
                    title: 'Sign In to Start Quiz',
                    message:
                        'Please sign in to take quizzes and save your scores.',
                  );
                  if (!loggedIn || !context.mounted) return;
                }
                context.push(
                  RoutesPath.quizscreen,
                  extra: {
                    'categoryId': params.categoryId,
                    'title': lecture.title,
                    'courseId': params.courseId,
                    if (lecture.quizId != null && lecture.quizId!.isNotEmpty)
                      'quizId': lecture.quizId,
                  },
                );
              }
            : isSelected
                ? null
                : () {
                    ref
                        .read(courseContentNotifierProvider(params).notifier)
                        .playLecture(lecture, section);
                  },
      ),
    );
  }
}
