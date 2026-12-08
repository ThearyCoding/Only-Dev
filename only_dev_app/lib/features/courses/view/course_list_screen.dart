import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/core/app_style.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/widgets/course_widget/course_list_widget.dart';
import 'package:only_dev_app/widgets/loadings_widget/build_shimmer_course_card_v2.dart';
import 'package:only_dev_app/widgets/loadings_widget/build_tap_shimmer_widget.dart';

class CourseListScreen extends ConsumerStatefulWidget {
  const CourseListScreen({super.key});

  @override
  ConsumerState<CourseListScreen> createState() => _CourseListScreenState();
}

class _CourseListScreenState extends ConsumerState<CourseListScreen>
    with SingleTickerProviderStateMixin {
  final PageStorageBucket _bucket = PageStorageBucket();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = ref.read(courseListNotifierProvider);
      if (provider.tabController == null) {
        provider.fetchCategories(this);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDarkMode = Theme.of(context).brightness == Brightness.dark;
    final enrollmentProvider = ref.watch(enrollmentNotifierProvider);
    final provider = ref.watch(courseListNotifierProvider);
    return Scaffold(
      appBar: AppBar(
        elevation: 0,
        scrolledUnderElevation: 0,
        automaticallyImplyLeading: false,
        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
        title: Text(
          'Explore',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.3,
            color: isDarkMode ? Colors.white : const Color(0xFF0F172A),
          ),
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(52),
          child: Builder(
            builder: (context) {
              if (provider.isLoadingCategories) {
                return const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                  child: BuildTapShimmerWidget(),
                );
              }
              if (provider.categories.isEmpty ||
                  provider.tabController == null) {
                return const SizedBox.shrink();
              }

              return Container(
                alignment: Alignment.centerLeft,
                padding: const EdgeInsets.only(top: 6, bottom: 10),
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(
                      color: isDarkMode ? Colors.white10 : Colors.grey.shade200,
                    ),
                  ),
                ),
                child: TabBar(
                  controller: provider.tabController,
                  isScrollable: true,
                  tabAlignment: TabAlignment.start,
                  onTap: provider.onTabTapped,
                  dividerColor: Colors.transparent,
                  indicatorSize: TabBarIndicatorSize.tab,
                  splashFactory: NoSplash.splashFactory,
                  overlayColor: WidgetStateProperty.all(Colors.transparent),
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  labelPadding: const EdgeInsets.symmetric(horizontal: 16),
                  labelColor: Colors.white,
                  unselectedLabelColor:
                      isDarkMode ? Colors.white60 : const Color(0xFF64748B),
                  labelStyle: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                  unselectedLabelStyle: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                  ),
                  indicator: BoxDecoration(
                    color: AppStyle.primaryColor,
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: [
                      BoxShadow(
                        color: AppStyle.primaryColor.withValues(alpha: 0.28),
                        blurRadius: 8,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  tabs: provider.categories
                      .map((category) => Tab(
                            text: category.title,
                            height: 36,
                          ))
                      .toList(),
                ),
              );
            },
          ),
        ),
      ),
      body: Builder(
        builder: (context) {
          if (provider.categories.isEmpty || provider.tabController == null) {
            return const BuildShimmerCourseCardV2();
          }

          return PageStorage(
            bucket: _bucket,
            child: TabBarView(
              physics: const NeverScrollableScrollPhysics(),
              controller: provider.tabController,
              children: provider.categories.map((category) {
                final index = provider.categories.indexOf(category);
                return CourseListWidget(
                  categoryId: category.id,
                  index: index,
                  enrollmentProvider: enrollmentProvider,
                  allCoursesProvider: provider,
                );
              }).toList(),
            ),
          );
        },
      ),
    );
  }
}
