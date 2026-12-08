import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/utils/number_format_utils.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/utils/time_utils.dart';

class CourseVideoHeaderWidget extends ConsumerWidget {
  final CourseContentParams params;
  final VoidCallback onMoreTap;

  const CourseVideoHeaderWidget({
    super.key,
    required this.params,
    required this.onMoreTap,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(courseContentNotifierProvider(params));
    final lecture = state.currentLecture;

    if (lecture == null) {
      return const SizedBox.shrink();
    }

    final isDark = Theme.of(context).brightness == Brightness.dark;
    final primaryTextColor = isDark ? Colors.white : Colors.black87;
    final secondaryTextColor = isDark ? Colors.white60 : Colors.black54;

    final formattedViews = formatCompactNumber(lecture.views);
    final formattedDate = TimeUtils.formatTimestamp(lecture.createdAt);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            lecture.title,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 16.5,
              fontWeight: FontWeight.w700,
              letterSpacing: -0.2,
              color: primaryTextColor,
              height: 1.3,
            ),
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Icon(
                Icons.visibility_outlined,
                size: 14,
                color: secondaryTextColor,
              ),
              const SizedBox(width: 4),
              Text(
                '$formattedViews Views',
                style: TextStyle(fontSize: 12, color: secondaryTextColor),
              ),
              const SizedBox(width: 8),
              Text(
                '•  $formattedDate',
                style: TextStyle(fontSize: 12, color: secondaryTextColor),
              ),
              const Spacer(),
              _ListenOnlyChip(
                isOn: state.isListenOnly,
                onTap: () => ref
                    .read(courseContentNotifierProvider(params).notifier)
                    .toggleListenOnly(),
              ),
              const SizedBox(width: 8),
              InkWell(
                onTap: onMoreTap,
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: Theme.of(context)
                        .colorScheme
                        .primary
                        .withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Details',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Theme.of(context).colorScheme.primary,
                        ),
                      ),
                      const SizedBox(width: 2),
                      Icon(
                        Icons.keyboard_arrow_down_rounded,
                        size: 16,
                        color: Theme.of(context).colorScheme.primary,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Switches the lesson player between video and "Listen only" (audio with the
/// video hidden).
class _ListenOnlyChip extends StatelessWidget {
  final bool isOn;
  final VoidCallback onTap;

  const _ListenOnlyChip({required this.isOn, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    final foreground = isOn ? Colors.white : primary;

    return Semantics(
      button: true,
      toggled: isOn,
      label: 'Listen only',
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            color: isOn ? primary : primary.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                isOn ? Icons.headphones_rounded : Icons.headphones_outlined,
                size: 14,
                color: foreground,
              ),
              const SizedBox(width: 4),
              Text(
                'Listen',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: foreground,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
