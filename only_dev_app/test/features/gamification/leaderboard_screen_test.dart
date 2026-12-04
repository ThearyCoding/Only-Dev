import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/gamification/model/leaderboard_entry_model.dart';
import 'package:only_dev_app/features/gamification/provider/leaderboard_provider.dart';
import 'package:only_dev_app/features/gamification/view/leaderboard_screen.dart';

class _FakeLeaderboardNotifier extends StateNotifier<LeaderboardState>
    implements LeaderboardNotifier {
  _FakeLeaderboardNotifier(super.state);

  @override
  Future<void> loadLeaderboard() async {}
}

void main() {
  testWidgets('LeaderboardScreen renders ranked learners', (tester) async {
    const entry = LeaderboardEntryModel(
      id: 'l1',
      fullName: 'Theary Chorn',
      totalLessonsCompleted: 24,
      longestStreakDays: 10,
      currentStreakDays: 5,
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          leaderboardProvider.overrideWith(
            (ref) => _FakeLeaderboardNotifier(
              const LeaderboardState(entries: [entry]),
            ),
          ),
        ],
        child: const MaterialApp(home: LeaderboardScreen()),
      ),
    );

    expect(find.text('Top Learners'), findsOneWidget);
    expect(find.text('#1'), findsOneWidget);
    expect(find.text('Theary Chorn'), findsOneWidget);
    expect(find.text('5d'), findsOneWidget);
  });
}
