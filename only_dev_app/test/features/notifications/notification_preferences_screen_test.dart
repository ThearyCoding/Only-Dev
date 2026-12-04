import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/notifications/model/notification_preferences_model.dart';
import 'package:only_dev_app/features/notifications/provider/notification_preferences_provider.dart';
import 'package:only_dev_app/features/notifications/view/notification_preferences_screen.dart';

class _FakeNotificationPrefsNotifier
    extends StateNotifier<NotificationPreferencesState>
    implements NotificationPreferencesNotifier {
  _FakeNotificationPrefsNotifier(super.state);

  @override
  Future<void> loadPreferences() async {}

  @override
  Future<void> updateFlag({
    bool? announcements,
    bool? discussionReplies,
    bool? promotions,
    bool? quizReminders,
  }) async {
    state = state.copyWith(
      prefs: state.prefs.copyWith(
        announcements: announcements,
        discussionReplies: discussionReplies,
        promotions: promotions,
        quizReminders: quizReminders,
      ),
    );
  }
}

void main() {
  testWidgets('NotificationPreferencesScreen renders all four toggles',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          notificationPreferencesProvider.overrideWith(
            (ref) => _FakeNotificationPrefsNotifier(
              const NotificationPreferencesState(
                prefs: NotificationPreferencesModel(),
              ),
            ),
          ),
        ],
        child: const MaterialApp(home: NotificationPreferencesScreen()),
      ),
    );

    expect(find.text('Notification Preferences'), findsOneWidget);
    expect(find.text('Course Announcements'), findsOneWidget);
    expect(find.text('Q&A Discussion Replies'), findsOneWidget);
    expect(find.text('Quiz & Streak Reminders'), findsOneWidget);
    expect(find.text('Promotions & Discounts'), findsOneWidget);
  });
}
