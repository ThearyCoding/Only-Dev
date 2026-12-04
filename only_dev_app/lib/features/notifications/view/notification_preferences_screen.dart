import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/features/notifications/provider/notification_preferences_provider.dart';

class NotificationPreferencesScreen extends ConsumerWidget {
  const NotificationPreferencesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(notificationPreferencesProvider);
    final notifier = ref.read(notificationPreferencesProvider.notifier);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notification Preferences'),
      ),
      body: state.isLoading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SwitchListTile.adaptive(
                  title: const Text('Course Announcements'),
                  subtitle: const Text(
                    'Updates and pinned notices from your instructors',
                  ),
                  value: state.prefs.announcements,
                  onChanged: (v) => notifier.updateFlag(announcements: v),
                ),
                SwitchListTile.adaptive(
                  title: const Text('Q&A Discussion Replies'),
                  subtitle: const Text(
                    'Replies to your course questions and discussions',
                  ),
                  value: state.prefs.discussionReplies,
                  onChanged: (v) => notifier.updateFlag(discussionReplies: v),
                ),
                SwitchListTile.adaptive(
                  title: const Text('Quiz & Streak Reminders'),
                  subtitle: const Text(
                    'Gentle reminders to keep your daily learning streak',
                  ),
                  value: state.prefs.quizReminders,
                  onChanged: (v) => notifier.updateFlag(quizReminders: v),
                ),
                SwitchListTile.adaptive(
                  title: const Text('Promotions & Discounts'),
                  subtitle: const Text(
                    'Special promo codes and new course launches',
                  ),
                  value: state.prefs.promotions,
                  onChanged: (v) => notifier.updateFlag(promotions: v),
                ),
              ],
            ),
    );
  }
}
