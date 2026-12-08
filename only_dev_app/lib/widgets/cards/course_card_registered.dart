import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/widgets/app_widgets/app_zoom_tap.dart';

import '../../model/courses_model.dart';
import '../../routes/app_routes.dart';
import '../../theme/app_palette.dart';
import '../app_widgets/app_image_widget.dart';

/// A course the user is enrolled in, as a compact row: thumbnail, title,
/// instructor and progress. Tapping opens the course.
class CourseCardRegistered extends StatelessWidget {
  final CourseModel course;

  /// 0–100, from the enrollment.
  final int percentComplete;

  /// Extra content under the progress, e.g. the certificate button.
  final Widget? footer;

  const CourseCardRegistered({
    super.key,
    required this.course,
    required this.percentComplete,
    this.footer,
  });

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final percent = percentComplete.clamp(0, 100);
    final isCompleted = percent >= 100;
    final instructor = course.instructor?.fullName.trim() ?? '';
    final totalLessons = course.totalLessons ?? 0;
    final doneLessons = (totalLessons * percent / 100).round();

    return AppZoomTap(
      onTap: () {
        context.push(RoutesPath.topicScreen, extra: {
          'categoryId': course.categoryId,
          'courseId': course.id,
          'title': course.title,
        });
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: palette.cardDecoration(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppImageWidget(
                  imageUrl: course.imageUrl,
                  blurHash: course.blurHash,
                  width: 112,
                  height: 70,
                  fit: BoxFit.cover,
                  borderRadius: BorderRadius.circular(10),
                  backgroundColor: palette.iconTile,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        course.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                          height: 1.3,
                          color: palette.textPrimary,
                        ),
                      ),
                      if (instructor.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          instructor,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            color: palette.textSecondary,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: percent / 100,
                minHeight: 6,
                backgroundColor: palette.iconTile,
                valueColor: AlwaysStoppedAnimation<Color>(palette.accent),
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                if (totalLessons > 0)
                  Text(
                    '$doneLessons of $totalLessons lessons',
                    style: TextStyle(fontSize: 12, color: palette.textSecondary),
                  ),
                const Spacer(),
                if (isCompleted) ...[
                  Icon(Icons.check_circle_rounded,
                      size: 14, color: palette.accent),
                  const SizedBox(width: 4),
                  Text(
                    'Completed',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: palette.accent,
                    ),
                  ),
                ] else
                  Text(
                    '$percent%',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: palette.textPrimary,
                    ),
                  ),
              ],
            ),
            if (footer != null) ...[
              const SizedBox(height: 10),
              footer!,
            ],
          ],
        ),
      ),
    );
  }
}
