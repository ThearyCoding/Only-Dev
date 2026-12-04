import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/quizzes/model/quiz_attempt_model.dart';
import 'package:only_dev_app/features/quizzes/provider/quiz_attempts_provider.dart';
import 'package:only_dev_app/features/quizzes/view/my_quiz_attempts_screen.dart';

class _FakeQuizAttemptsNotifier extends StateNotifier<QuizAttemptsState>
    implements QuizAttemptsNotifier {
  _FakeQuizAttemptsNotifier(super.state);

  @override
  Future<void> loadMyAttempts() async {}
}

void main() {
  testWidgets('MyQuizAttemptsScreen renders attempt score and pass badge',
      (tester) async {
    const attempt = QuizAttemptModel(
      id: 'att-1',
      scorePercent: 90,
      passed: true,
      quizTitle: 'Riverpod Basics',
      courseTitle: 'Master Flutter',
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          quizAttemptsProvider.overrideWith(
            (ref) => _FakeQuizAttemptsNotifier(
              const QuizAttemptsState(items: [attempt]),
            ),
          ),
        ],
        child: const MaterialApp(home: MyQuizAttemptsScreen()),
      ),
    );

    expect(find.text('My Quiz Attempts'), findsOneWidget);
    expect(find.text('Riverpod Basics'), findsOneWidget);
    expect(find.text('90%'), findsOneWidget);
    expect(find.text('Passed'), findsOneWidget);
  });
}
