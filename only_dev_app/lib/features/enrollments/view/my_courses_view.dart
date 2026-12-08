import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:only_dev_app/core/viewmodel/base_view.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/features/certificates/provider/certificates_provider.dart';
import 'package:only_dev_app/generated/l10n.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/theme/app_palette.dart';
import 'package:only_dev_app/utils/app_toast_utils.dart';
import 'package:only_dev_app/utils/auth_guard_utils.dart';
import 'package:only_dev_app/widgets/cards/course_card_registered.dart';
import '../viewmodel/enrollments_viewmodel.dart';

class MyCoursesView extends StatefulWidget {
  const MyCoursesView({super.key});

  @override
  State<MyCoursesView> createState() => _MyCoursesViewState();
}

class _MyCoursesViewState extends State<MyCoursesView>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final localization = AppLocalizations.of(context);

    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
        leading: IconButton(
          splashRadius: 20,
          tooltip: 'Back',
          icon: Icon(
            Icons.arrow_back_ios,
            size: 16,
            color: palette.textPrimary,
          ),
          onPressed: () => context.pop(),
        ),
        title: Text(
          localization.myCourses,
          style: TextStyle(
            color: palette.textPrimary,
            fontWeight: FontWeight.bold,
          ),
        ),
        bottom: TabBar(
          labelColor: palette.accent,
          unselectedLabelColor: palette.textSecondary,
          labelStyle: const TextStyle(fontWeight: FontWeight.w700),
          splashFactory: NoSplash.splashFactory,
          overlayColor: WidgetStateProperty.resolveWith<Color?>(
              (Set<WidgetState> states) {
            return states.contains(WidgetState.focused)
                ? null
                : Colors.transparent;
          }),
          controller: _tabController,
          indicatorPadding:
              const EdgeInsets.symmetric(horizontal: 5, vertical: 5),
          indicator: BoxDecoration(
            color: palette.accentSoft,
            borderRadius: BorderRadius.circular(10),
          ),
          tabs: [
            Tab(text: localization.ongoing),
            Tab(text: localization.downloaded),
            Tab(text: localization.completed),
          ],
        ),
      ),
      body: !AuthGuard.isAuthenticated()
          ? Center(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 32.0),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        color: palette.accentSoft,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.video_library_outlined,
                        size: 40,
                        color: palette.accent,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      'Track Your Learning',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Sign in to access your enrolled courses, continue where you left off, and view your progress.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 14,
                        height: 1.4,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: 220,
                      height: 46,
                      child: ElevatedButton.icon(
                        onPressed: () => context.push(RoutesPath.login),
                        icon: const Icon(Icons.login_rounded, size: 18),
                        label: const Text('Sign In / Register'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: palette.accent,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            )
          : BaseView<EnrollmentsViewModel>(
              onModelReady: (model) {
                model.fetchMyEnrollments();
                model.loadDownloadedVideos();
              },
              builder: (context, model, child) {
                return TabBarView(
                  controller: _tabController,
                  children: [
                    _buildEnrollmentList(
                      context,
                      enrollments: model.ongoingEnrollments,
                      isLoading: model.isBusy,
                      onRefresh: model.fetchMyEnrollments,
                      emptyIcon: Icons.play_circle_outline_rounded,
                      emptyMessage: localization.noRegisteredCoursesFound,
                    ),
                    _buildDownloadedList(context, model),
                    _buildEnrollmentList(
                      context,
                      enrollments: model.completedEnrollments,
                      isLoading: model.isBusy,
                      onRefresh: model.fetchMyEnrollments,
                      emptyIcon: Icons.emoji_events_outlined,
                      emptyMessage: localization.noCompletedCoursesFound,
                    ),
                  ],
                );
              },
            ),
    );
  }

  Widget _buildEnrollmentList(
    BuildContext context, {
    required List<EnrollmentModel> enrollments,
    required bool isLoading,
    required Future<void> Function() onRefresh,
    required IconData emptyIcon,
    required String emptyMessage,
  }) {
    if (isLoading && enrollments.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    return RefreshIndicator(
      onRefresh: onRefresh,
      child: enrollments.isEmpty
          ? _EmptyState(icon: emptyIcon, message: emptyMessage)
          : ListView.builder(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
              itemCount: enrollments.length,
              itemBuilder: (ctx, index) {
                final enrollment = enrollments[index];
                final course = enrollment.course ??
                    CourseModel(
                      id: enrollment.courseId,
                      title: 'Course ${enrollment.courseId}',
                      imageUrl: '',
                      categoryId: '',
                      adminId: '',
                    );
                final isCompleted =
                    enrollment.isCompleted || enrollment.percentComplete >= 100;

                return CourseCardRegistered(
                  course: course,
                  percentComplete:
                      isCompleted ? 100 : enrollment.percentComplete,
                  footer: isCompleted
                      ? _CertificateButton(courseId: enrollment.courseId)
                      : null,
                );
              },
            ),
    );
  }

  Widget _buildDownloadedList(
    BuildContext context,
    EnrollmentsViewModel model,
  ) {
    final downloadedVideos = model.downloadedVideos;
    if (downloadedVideos.isEmpty) {
      return const _EmptyState(
        icon: Icons.download_for_offline_outlined,
        message: 'No downloaded videos found',
      );
    }

    final palette = AppPalette.of(context);
    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      itemCount: downloadedVideos.length,
      itemBuilder: (ctx, index) {
        final videoName = downloadedVideos.elementAt(index);
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          decoration: palette.cardDecoration(radius: 14),
          child: ListTile(
            leading: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: palette.iconTile,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(Icons.offline_pin_rounded,
                  size: 20, color: palette.accent),
            ),
            title: Text(
              videoName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: palette.textPrimary,
              ),
            ),
            subtitle: Text(
              'Downloaded for offline viewing',
              style: TextStyle(fontSize: 12, color: palette.textSecondary),
            ),
            trailing: IconButton(
              tooltip: 'Delete download',
              icon: Icon(Icons.delete_outline_rounded, color: palette.danger),
              onPressed: () => model.deleteDownloadedVideo(videoName),
            ),
          ),
        );
      },
    );
  }
}

/// Icon + message for an empty tab. Scrollable so pull-to-refresh works.
class _EmptyState extends StatelessWidget {
  final IconData icon;
  final String message;

  const _EmptyState({required this.icon, required this.message});

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: SizedBox(
          height: constraints.maxHeight,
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
                      color: palette.iconTile,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(icon, size: 30, color: palette.icon),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    message,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.4,
                      color: palette.textSecondary,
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
}

/// "Claim Certificate" / "View Certificate" for a completed course.
class _CertificateButton extends ConsumerWidget {
  final String courseId;

  const _CertificateButton({required this.courseId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = AppPalette.of(context);
    final certState = ref.watch(certificatesProvider);
    final hasCert = certState.items.any(
      (c) => c.courseId == courseId && c.isActive,
    );

    return OutlinedButton.icon(
      style: OutlinedButton.styleFrom(
        foregroundColor: palette.accent,
        side: BorderSide(color: palette.accent.withValues(alpha: 0.5)),
        padding: const EdgeInsets.symmetric(vertical: 10),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      icon: Icon(
        hasCert ? Icons.verified_outlined : Icons.workspace_premium_outlined,
        size: 18,
      ),
      label: Text(hasCert ? 'View Certificate' : 'Claim Certificate'),
      onPressed: certState.isClaiming
          ? null
          : () async {
              if (hasCert) {
                context.push(RoutesPath.myCertificatesScreen);
                return;
              }
              final claimed = await ref
                  .read(certificatesProvider.notifier)
                  .claimCertificate(courseId);
              if (!context.mounted) return;
              if (claimed != null) {
                AppToastUtils.success(
                  'Certificate ${claimed.certificateCode} claimed!',
                );
                context.push(RoutesPath.myCertificatesScreen);
              } else {
                AppToastUtils.error('Unable to claim certificate yet.');
              }
            },
    );
  }
}
