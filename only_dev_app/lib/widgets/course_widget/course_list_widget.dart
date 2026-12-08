import 'package:material_ui/material_ui.dart';

import '../../generated/l10n.dart';
import '../../model/user_model.dart';
import 'package:only_dev_app/features/courses/provider/course_list_provider.dart';
import 'package:only_dev_app/features/enrollments/provider/enrollment_provider.dart';
import 'package:only_dev_app/widgets/loadings-widget/build_shimmer_course_card_v2.dart';
import '../cards/build_course_card_widget_ui_v2.dart';

class CourseListWidget extends StatefulWidget {
  final String categoryId;
  final int index;
  final CourseListProvider allCoursesProvider;
  final EnrollmentProvider enrollmentProvider;

  const CourseListWidget({
    super.key,
    required this.categoryId,
    required this.index,
    required this.allCoursesProvider,
    required this.enrollmentProvider,
  });

  @override
  CourseListWidgetState createState() => CourseListWidgetState();
}

class CourseListWidgetState extends State<CourseListWidget> {
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.hasClients &&
        _scrollController.position.pixels >=
            _scrollController.position.maxScrollExtent - 200) {
      if (widget.allCoursesProvider.hasMoreData &&
          !widget.allCoursesProvider.isPaginating) {
        widget.allCoursesProvider.fetchCourses(isPagination: true);
      }
    }
  }

  Future<void> _onRefresh() async {
    await widget.allCoursesProvider.refreshCourses();
  }

  @override
  Widget build(BuildContext context) {
    final localization = AppLocalizations.of(context);
    return ListenableBuilder(
      listenable: widget.allCoursesProvider,
      builder: (context, child) {
        if (widget.allCoursesProvider.categoryLoadingMap[widget.categoryId] ??
            false) {
          return const BuildShimmerCourseCardV2();
        }

        if (widget.allCoursesProvider.courses.isEmpty) {
          final isDark = Theme.of(context).brightness == Brightness.dark;
          return RefreshIndicator(
            onRefresh: _onRefresh,
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              child: SizedBox(
                height: MediaQuery.of(context).size.height * 0.6,
                child: Center(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 32),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 64,
                          height: 64,
                          decoration: BoxDecoration(
                            color: isDark
                                ? const Color(0xFF1E293B)
                                : const Color(0xFFF1F5F9),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.school_outlined,
                            size: 30,
                            color: isDark
                                ? Colors.white54
                                : const Color(0xFF64748B),
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          localization.noCoursesAvailable,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: isDark ? Colors.white : Colors.black87,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Pull down to refresh or choose another category.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13,
                            color: isDark
                                ? Colors.white54
                                : const Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          );
        }

        final itemCount = widget.allCoursesProvider.courses.length +
            (widget.allCoursesProvider.isPaginating ? 1 : 0);

        return RefreshIndicator(
          onRefresh: _onRefresh,
          child: ListView.separated(
            controller: _scrollController,
            physics: const AlwaysScrollableScrollPhysics(),
            key: PageStorageKey<String>(widget.categoryId),
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 24),
            itemCount: itemCount,
            separatorBuilder: (_, __) => const SizedBox(height: 10),
            itemBuilder: (context, idx) {
              if (idx == widget.allCoursesProvider.courses.length) {
                return const Padding(
                  padding: EdgeInsets.symmetric(vertical: 16.0),
                  child: Center(
                    child: CircularProgressIndicator(strokeWidth: 2.5),
                  ),
                );
              }

              final course = widget.allCoursesProvider.courses[idx];
              final quizCount =
                  widget.allCoursesProvider.quizCounts[course.id] ?? 0;
              final admin = course.instructor ??
                  widget.allCoursesProvider.adminMap[course.adminId] ??
                  UserModel.empty();
              final isEnrolled = course.isRegistered ||
                  widget.enrollmentProvider.isEnrolled(course.id);

              return CourseCardV2(
                course: course,
                admin: admin,
                quizCount: quizCount,
                isRegistered: isEnrolled,
                totalLectures: course.totalLessons ?? 10,
              );
            },
          ),
        );
      },
    );
  }
}
