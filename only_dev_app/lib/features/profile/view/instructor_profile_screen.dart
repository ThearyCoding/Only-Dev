import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/features/profile/provider/instructor_profile_provider.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';

class InstructorProfileScreen extends ConsumerWidget {
  const InstructorProfileScreen({
    super.key,
    required this.instructorId,
  });

  final String instructorId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(instructorProfileProvider(instructorId));
    final notifier = ref.read(instructorProfileProvider(instructorId).notifier);
    final profile = state.profile;
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: Text(profile?.fullName ?? 'Instructor Profile'),
      ),
      body: RefreshIndicator(
        onRefresh: notifier.loadProfile,
        child: state.isLoading && profile == null
            ? const Center(child: CircularProgressIndicator())
            : profile == null
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(24),
                    children: [
                      const SizedBox(height: 80),
                      Text(
                        state.error ?? 'Instructor not found',
                        textAlign: TextAlign.center,
                      ),
                    ],
                  )
                : ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    children: [
                      Row(
                        children: [
                          AppCircleAvatar(
                            imageUrl: profile.avatarUrl ?? '',
                            name: profile.fullName,
                            radius: 34,
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  profile.fullName,
                                  style: Theme.of(context)
                                      .textTheme
                                      .titleLarge
                                      ?.copyWith(fontWeight: FontWeight.bold),
                                ),
                                if (profile.headline != null &&
                                    profile.headline!.isNotEmpty) ...[
                                  const SizedBox(height: 4),
                                  Text(
                                    profile.headline!,
                                    style: Theme.of(context)
                                        .textTheme
                                        .bodyMedium
                                        ?.copyWith(
                                          color: colorScheme.onSurfaceVariant,
                                        ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: Card(
                              elevation: 0,
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Column(
                                  children: [
                                    Text(
                                      '${profile.totalCourses}',
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleLarge
                                          ?.copyWith(
                                              fontWeight: FontWeight.bold),
                                    ),
                                    const Text('Courses'),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Card(
                              elevation: 0,
                              child: Padding(
                                padding: const EdgeInsets.all(12),
                                child: Column(
                                  children: [
                                    Text(
                                      '${profile.totalStudents}',
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleLarge
                                          ?.copyWith(
                                              fontWeight: FontWeight.bold),
                                    ),
                                    const Text('Students'),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (profile.bio != null && profile.bio!.isNotEmpty) ...[
                        const SizedBox(height: 16),
                        Text(
                          'About',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          profile.bio!,
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ],
                      const SizedBox(height: 20),
                      Text(
                        'Published Courses',
                        style: Theme.of(context)
                            .textTheme
                            .titleMedium
                            ?.copyWith(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 10),
                      ...profile.courses.map(
                        (course) => Card(
                          elevation: 0,
                          margin: const EdgeInsets.only(bottom: 10),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                            side: BorderSide(color: colorScheme.outlineVariant),
                          ),
                          child: ListTile(
                            onTap: () => context.push(
                              '${RoutesPath.detailCourseScreen}/${course.id}',
                              extra: {
                                'categoryId': course.categoryId ?? '',
                                'courseId': course.id,
                              },
                            ),
                            leading: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: AppImageWidget(
                                imageUrl: course.thumbnailUrl ?? '',
                                width: 56,
                                height: 56,
                                fit: BoxFit.cover,
                              ),
                            ),
                            title: Text(
                              course.title,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style:
                                  const TextStyle(fontWeight: FontWeight.w600),
                            ),
                            subtitle: Text(
                              course.price == null || course.price == 0
                                  ? 'Free'
                                  : '\$${course.price!.toStringAsFixed(2)}',
                            ),
                            trailing: const Icon(Icons.chevron_right_rounded),
                          ),
                        ),
                      ),
                    ],
                  ),
      ),
    );
  }
}
