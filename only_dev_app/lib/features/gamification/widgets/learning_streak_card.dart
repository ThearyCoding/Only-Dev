import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/features/gamification/provider/gamification_provider.dart';
import 'package:only_dev_app/routes/app_routes.dart';

class LearningStreakCard extends ConsumerWidget {
  const LearningStreakCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(gamificationProvider);
    final profile = state.profile;
    final colorScheme = Theme.of(context).colorScheme;

    if (state.isLoading && profile == null) {
      return const SizedBox.shrink();
    }

    final currentStreak = profile?.currentStreakDays ?? 0;
    final longestStreak = profile?.longestStreakDays ?? 0;
    final lessonsDone = profile?.totalLessonsCompleted ?? 0;
    final unlockedBadges =
        (profile?.badges ?? const []).where((b) => b.unlocked).toList();

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: colorScheme.outlineVariant),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.local_fire_department_rounded,
                  color: currentStreak > 0 ? Colors.orange : colorScheme.outline,
                ),
                const SizedBox(width: 8),
                Text(
                  '$currentStreak-Day Streak',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                ),
                const Spacer(),
                Text(
                  'Best: $longestStreak d  •  $lessonsDone lessons',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: colorScheme.onSurfaceVariant,
                      ),
                ),
                IconButton(
                  icon: const Icon(Icons.leaderboard_outlined, size: 18),
                  tooltip: 'Top Learners',
                  visualDensity: VisualDensity.compact,
                  onPressed: () => context.push(RoutesPath.leaderboardScreen),
                ),
              ],
            ),
            if (unlockedBadges.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: unlockedBadges
                    .map(
                      (b) => Chip(
                        avatar: Icon(_iconForBadge(b.id), size: 16),
                        label: Text(b.title),
                        visualDensity: VisualDensity.compact,
                      ),
                    )
                    .toList(),
              ),
            ],
          ],
        ),
      ),
    );
  }

  IconData _iconForBadge(String id) {
    switch (id) {
      case 'learning_path_completed':
        return Icons.layers_rounded;
      case 'streak_3':
      case 'streak_7':
        return Icons.local_fire_department_rounded;
      default:
        return Icons.emoji_events_rounded;
    }
  }
}
