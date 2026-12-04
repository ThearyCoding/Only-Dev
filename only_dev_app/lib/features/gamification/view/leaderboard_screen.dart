import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/features/gamification/provider/leaderboard_provider.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';

class LeaderboardScreen extends ConsumerWidget {
  const LeaderboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(leaderboardProvider);
    final notifier = ref.read(leaderboardProvider.notifier);
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Top Learners'),
      ),
      body: RefreshIndicator(
        onRefresh: notifier.loadLeaderboard,
        child: state.isLoading && state.entries.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : state.entries.isEmpty
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(24),
                    children: [
                      const SizedBox(height: 100),
                      Icon(
                        Icons.leaderboard_outlined,
                        size: 64,
                        color: colorScheme.primary,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'No Leaderboard Activity Yet',
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ],
                  )
                : ListView.separated(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    itemCount: state.entries.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, index) {
                      final entry = state.entries[index];
                      final rank = index + 1;
                      return Card(
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: BorderSide(color: colorScheme.outlineVariant),
                        ),
                        child: ListTile(
                          leading: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              SizedBox(
                                width: 26,
                                child: Text(
                                  '#$rank',
                                  style: Theme.of(context)
                                      .textTheme
                                      .titleMedium
                                      ?.copyWith(
                                        fontWeight: FontWeight.bold,
                                        color: rank <= 3
                                            ? Colors.amber.shade700
                                            : colorScheme.onSurfaceVariant,
                                      ),
                                ),
                              ),
                              AppCircleAvatar(
                                imageUrl: entry.avatarUrl ?? '',
                                name: entry.fullName,
                                radius: 20,
                              ),
                            ],
                          ),
                          title: Text(
                            entry.fullName,
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          subtitle: Text(
                            '${entry.totalLessonsCompleted} lessons • Best streak: ${entry.longestStreakDays}d',
                          ),
                          trailing: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.local_fire_department_rounded,
                                color: Colors.orange,
                                size: 18,
                              ),
                              const SizedBox(width: 2),
                              Text('${entry.currentStreakDays}d'),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
      ),
    );
  }
}
