import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/generated/l10n.dart';
import 'package:only_dev_app/model/courses_model.dart';
import 'package:only_dev_app/model/user_model.dart';
import 'package:only_dev_app/widgets/cards/build_course_card_widget_ui_v2.dart';
import 'package:only_dev_app/widgets/loadings_widget/build_shimmer_course_card_v2.dart';

enum HomeCourseTabType { all, recent, popular }

/// Unified Home tab course list widget replacing the three duplicate
/// `TabItemLessonsWidget`, `TabItemRecentWidget`, and `TabItemPopularWidget`.
class HomeCourseListTab extends ConsumerStatefulWidget {
  final HomeCourseTabType type;

  const HomeCourseListTab({
    super.key,
    required this.type,
  });

  @override
  ConsumerState<HomeCourseListTab> createState() => _HomeCourseListTabState();
}

class _HomeCourseListTabState extends ConsumerState<HomeCourseListTab>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final courseProvider = ref.watch(courseNotifierProvider);
    final adminProvider = ref.watch(adminNotifierProvider);
    final enrollmentProvider = ref.watch(enrollmentNotifierProvider);

    final (bool isLoading, List<CourseModel> items, String emptyMessage) =
        switch (widget.type) {
      HomeCourseTabType.all => (
          courseProvider.isLoading,
          courseProvider.courses,
          AppLocalizations.of(context).noCoursesAvailable,
        ),
      HomeCourseTabType.recent => (
          courseProvider.isLoadingRecentCourses,
          courseProvider.recentCourses,
          'No recent courses available.',
        ),
      HomeCourseTabType.popular => (
          courseProvider.isLoadingPopularCourses,
          courseProvider.popularCourses,
          'No popular courses available.',
        ),
    };

    if (isLoading) {
      return const BuildShimmerCourseCardV2();
    }

    if (items.isEmpty) {
      return Center(child: Text(emptyMessage));
    }

    final listView = ListView.builder(
      padding: const EdgeInsets.only(bottom: 100),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final course = items[index];
        final quizCount = courseProvider.quizCounts[course.id] ?? 0;
        final admin = course.instructor ??
            adminProvider.admins.firstWhere(
              (a) => a.id == course.adminId,
              orElse: () => UserModel.empty(),
            );
        final totalLectures =
            courseProvider.lecturesMap[course.id] ?? course.totalLessons ?? 0;
        final isEnrolled =
            course.isRegistered || enrollmentProvider.isEnrolled(course.id);

        return CourseCardV2(
          key: widget.type == HomeCourseTabType.all ? Key(course.id) : null,
          course: course,
          admin: admin,
          quizCount: quizCount,
          isRegistered: isEnrolled,
          totalLectures: totalLectures,
        );
      },
    );

    if (widget.type == HomeCourseTabType.all) {
      return RefreshIndicator(
        onRefresh: () async {
          await courseProvider.fetchCourses();
        },
        child: listView,
      );
    }

    return listView;
  }
}
