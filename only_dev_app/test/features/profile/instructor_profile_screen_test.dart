import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/profile/model/instructor_profile_model.dart';
import 'package:only_dev_app/features/profile/provider/instructor_profile_provider.dart';
import 'package:only_dev_app/features/profile/view/instructor_profile_screen.dart';

class _FakeInstructorProfileNotifier
    extends StateNotifier<InstructorProfileState>
    implements InstructorProfileNotifier {
  _FakeInstructorProfileNotifier(this.instructorId, super.state);

  @override
  final String instructorId;

  @override
  Future<void> loadProfile() async {}
}

void main() {
  testWidgets(
      'InstructorProfileScreen renders instructor bio, stats, and published courses',
      (tester) async {
    const profile = InstructorProfileModel(
      id: 'inst-1',
      fullName: 'Sarah Connor',
      headline: 'Flutter & AI Engineer',
      bio: 'Building production apps.',
      totalCourses: 2,
      totalStudents: 150,
      courses: [
        InstructorCourseItem(
          id: 'c1',
          title: 'Master Flutter',
          price: 49.0,
        ),
      ],
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          instructorProfileProvider('inst-1').overrideWith(
            (ref) => _FakeInstructorProfileNotifier(
              'inst-1',
              const InstructorProfileState(profile: profile),
            ),
          ),
        ],
        child: const MaterialApp(
          home: InstructorProfileScreen(instructorId: 'inst-1'),
        ),
      ),
    );

    expect(find.text('Sarah Connor'), findsWidgets);
    expect(find.text('Flutter & AI Engineer'), findsOneWidget);
    expect(find.text('150'), findsOneWidget);
    expect(find.text('Master Flutter'), findsOneWidget);
  });
}
