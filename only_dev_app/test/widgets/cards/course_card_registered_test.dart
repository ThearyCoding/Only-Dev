import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/model/courses_model.dart';
import 'package:only_dev_app/model/user_model.dart';
import 'package:only_dev_app/widgets/cards/course_card_registered.dart';

UserModel _instructor() => UserModel(
      uid: 'ins-1',
      firstName: 'John',
      lastName: 'Doe',
      fullName: 'John Doe',
      photoURL: '',
      email: 'john.doe@onlydev.com',
      gender: 1,
      dob: '1990-01-01',
      bgColor: '',
      backgroundColor: '',
      role: 'INSTRUCTOR',
    );

CourseModel _course({int? totalLessons, UserModel? instructor}) => CourseModel(
      id: 'c-1',
      title: 'Flutter From Zero',
      imageUrl: '',
      categoryId: 'cat-1',
      adminId: 'a-1',
      totalLessons: totalLessons,
      instructor: instructor,
    );

Future<void> _pump(WidgetTester tester, Widget card) => tester.pumpWidget(
      MaterialApp(home: Scaffold(body: SingleChildScrollView(child: card))),
    );

void main() {
  testWidgets('shows title, instructor, lessons and percent', (tester) async {
    await _pump(
      tester,
      CourseCardRegistered(
        course: _course(totalLessons: 20, instructor: _instructor()),
        percentComplete: 45,
      ),
    );

    expect(find.text('Flutter From Zero'), findsOneWidget);
    expect(find.text('John Doe'), findsOneWidget);
    expect(find.text('9 of 20 lessons'), findsOneWidget);
    expect(find.text('45%'), findsOneWidget);
    expect(find.text('Completed'), findsNothing);
  });

  testWidgets('hides unknown instructor and lesson count', (tester) async {
    await _pump(
      tester,
      CourseCardRegistered(course: _course(), percentComplete: 10),
    );

    expect(find.textContaining('A Course by'), findsNothing);
    expect(find.textContaining('lessons'), findsNothing);
    expect(find.text('10%'), findsOneWidget);
  });

  testWidgets('completed course shows badge and footer', (tester) async {
    await _pump(
      tester,
      CourseCardRegistered(
        course: _course(totalLessons: 8),
        percentComplete: 100,
        footer: const Text('Claim Certificate'),
      ),
    );

    expect(find.text('Completed'), findsOneWidget);
    expect(find.text('8 of 8 lessons'), findsOneWidget);
    expect(find.text('Claim Certificate'), findsOneWidget);
  });
}
