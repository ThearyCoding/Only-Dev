import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/widgets/app_widgets/app_sliding_panel.dart';

import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/features/courses/widgets/course_curriculum_tab_widget.dart';
import 'package:only_dev_app/features/courses/widgets/course_description_sheet.dart';
import 'package:only_dev_app/features/courses/widgets/course_quiz_tab_widget.dart';
import 'package:only_dev_app/features/courses/widgets/course_video_header_widget.dart';
import 'package:only_dev_app/features/courses/widgets/course_video_player_widget.dart';
import 'package:only_dev_app/generated/l10n.dart';
import 'package:only_dev_app/routes/app_routes.dart';

class CourseContentScreen extends ConsumerStatefulWidget {
  final String? title;
  final String? courseId;
  final String? categoryId;

  const CourseContentScreen({
    super.key,
    this.title,
    this.courseId,
    this.categoryId,
  });

  @override
  ConsumerState<CourseContentScreen> createState() => _CourseContentScreenState();
}

class _CourseContentScreenState extends ConsumerState<CourseContentScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final AppSlidingPanelController _panelController =
      AppSlidingPanelController();
  final PageStorageBucket _bucket = PageStorageBucket();

  late CourseContentParams _params;

  @override
  void initState() {
    super.initState();
    _params = CourseContentParams(
      courseId: widget.courseId?.toString() ?? '',
      categoryId: widget.categoryId?.toString() ?? '',
    );

    _tabController = TabController(length: 2, vsync: this);

    _tabController.addListener(() {
      if (!_tabController.indexIsChanging) {
        ref
            .read(courseContentNotifierProvider(_params).notifier)
            .setActiveTab(_tabController.index);
      }
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_params.courseId.isNotEmpty) {
        ref.read(courseContentNotifierProvider(_params).notifier).initialize();
      }
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localization = AppLocalizations.of(context);

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
        title: Text(
          widget.title ?? 'Topics',
          style: TextStyle(
            color: isDark ? Colors.white : Colors.black,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        elevation: 0,
        titleSpacing: 0,
        leading: IconButton(
          splashRadius: 20,
          tooltip: localization.back,
          icon: Icon(
            Icons.arrow_back_ios_new_rounded,
            size: 18,
            color: isDark ? Colors.white : Colors.black87,
          ),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go(RoutesPath.home);
            }
          },
        ),
        actions: [
          IconButton(
            tooltip: 'Lesson Q&A',
            icon: Icon(
              Icons.forum_outlined,
              color: isDark ? Colors.white : Colors.black87,
            ),
            onPressed: () {
              final contentState =
                  ref.read(courseContentNotifierProvider(_params));
              final lessonId = contentState.selectedLectureId;
              final lessonTitle = contentState.currentLecture?.title;
              final query = lessonId.isNotEmpty ? '?lessonId=$lessonId' : '';
              context.push(
                '${RoutesPath.courseDiscussionsScreen}/${widget.courseId}$query',
                extra: lessonTitle != null
                    ? 'Q&A: $lessonTitle'
                    : (widget.title ?? 'Course Q&A'),
              );
            },
          ),
        ],
      ),
      body: AppSlidingPanel(
        controller: _panelController,
        maxHeight: 600,
        color: Theme.of(context).scaffoldBackgroundColor,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
        onPanelClosed: () {
          ref.read(courseContentNotifierProvider(_params).notifier).setPanelOpen(false);
        },
        onPanelOpened: () {
          ref.read(courseContentNotifierProvider(_params).notifier).setPanelOpen(true);
        },
        panel: CourseDescriptionSheet(
          params: _params,
          onClose: () {
            _panelController.close();
          },
        ),
        // Keep this page portrait-shaped while the player is fullscreen in
        // landscape (it sits behind the fullscreen route). The tree must not
        // change, otherwise the inline BetterPlayer is disposed and the
        // fullscreen route pops.
        body: _PortraitShapedLayout(
          child: Column(
          children: [
            CourseVideoPlayerWidget(params: _params),
            CourseVideoHeaderWidget(
              params: _params,
              onMoreTap: () {
                _panelController.open();
              },
            ),
            Container(
              height: 44,
              margin: const EdgeInsets.fromLTRB(16, 4, 16, 8),
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF1E293B)
                    : const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: isDark ? Colors.white10 : Colors.grey.shade200,
                ),
              ),
              child: TabBar(
                controller: _tabController,
                dividerColor: Colors.transparent,
                indicatorSize: TabBarIndicatorSize.tab,
                splashFactory: NoSplash.splashFactory,
                overlayColor: WidgetStateProperty.all(Colors.transparent),
                labelColor: isDark
                    ? Colors.white
                    : Theme.of(context).colorScheme.primary,
                unselectedLabelColor:
                    isDark ? Colors.white60 : Colors.grey.shade600,
                labelStyle: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
                unselectedLabelStyle: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                ),
                indicator: BoxDecoration(
                  color: isDark
                      ? Theme.of(context)
                          .colorScheme
                          .primary
                          .withValues(alpha: 0.28)
                      : Colors.white,
                  borderRadius: BorderRadius.circular(9),
                  boxShadow: isDark
                      ? null
                      : [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ],
                ),
                tabs: const [
                  Tab(
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.play_lesson_outlined, size: 16),
                        SizedBox(width: 6),
                        Text('Video'),
                      ],
                    ),
                  ),
                  Tab(
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.quiz_outlined, size: 16),
                        SizedBox(width: 6),
                        Text('Practice'),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: PageStorage(
                bucket: _bucket,
                child: TabBarView(
                  controller: _tabController,
                  children: [
                    CourseCurriculumTabWidget(
                      key: PageStorageKey('curriculum-${widget.courseId}'),
                      params: _params,
                    ),
                    CourseQuizTabWidget(
                      key: PageStorageKey('quiz-${widget.courseId}'),
                      params: _params,
                      title: widget.title ?? '',
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
        ),
      ),
    );
  }
}

/// Lays [child] out at portrait size when the screen is landscape and clips
/// the rest, so the page does not overflow while fullscreen video has rotated
/// the device. Uses the same widgets in both orientations so the subtree's
/// state is preserved.
class _PortraitShapedLayout extends StatelessWidget {
  const _PortraitShapedLayout({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final isLandscape = constraints.maxWidth > constraints.maxHeight;
        final width =
            isLandscape ? constraints.maxHeight : constraints.maxWidth;
        final height =
            isLandscape ? constraints.maxWidth : constraints.maxHeight;
        return ClipRect(
          child: OverflowBox(
            alignment: Alignment.topCenter,
            minWidth: width,
            maxWidth: width,
            minHeight: height,
            maxHeight: height,
            child: child,
          ),
        );
      },
    );
  }
}
