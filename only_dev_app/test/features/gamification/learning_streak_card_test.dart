import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/gamification/model/learning_streak_model.dart';
import 'package:only_dev_app/features/gamification/provider/gamification_provider.dart';
import 'package:only_dev_app/features/gamification/widgets/learning_streak_card.dart';

class _FakeGamificationNotifier extends StateNotifier<GamificationState>
    implements GamificationNotifier {
  _FakeGamificationNotifier(super.state);

  @override
  Future<void> loadProfile() async {}
}

void main() {
  testWidgets('LearningStreakCard renders streak days and unlocked badges',
      (tester) async {
    const profile = LearningStreakModel(
      currentStreakDays: 4,
      longestStreakDays: 7,
      totalLessonsCompleted: 12,
      badges: [
        BadgeModel(
          id: 'first_lesson',
          title: 'First Step',
          description: 'Completed first lesson',
          unlocked: true,
        ),
        BadgeModel(
          id: 'streak_3',
          title: '3-Day Streak',
          description: 'Learned 3 days in a row',
          unlocked: true,
        ),
      ],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          gamificationProvider.overrideWith(
            (ref) => _FakeGamificationNotifier(
              const GamificationState(profile: profile),
            ),
          ),
        ],
        child: const MaterialApp(
          home: Scaffold(body: LearningStreakCard()),
        ),
      ),
    );

    expect(find.text('4-Day Streak'), findsOneWidget);
    expect(find.text('First Step'), findsOneWidget);
    expect(find.text('3-Day Streak'), findsOneWidget);
  });
}
