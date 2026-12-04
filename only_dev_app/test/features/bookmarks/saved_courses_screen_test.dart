import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/bookmarks/model/bookmark_model.dart';
import 'package:only_dev_app/features/bookmarks/provider/bookmarks_provider.dart';
import 'package:only_dev_app/features/bookmarks/view/saved_courses_screen.dart';

class _FakeBookmarksNotifier extends StateNotifier<BookmarksState>
    implements BookmarksNotifier {
  _FakeBookmarksNotifier(super.state);

  @override
  Future<void> loadBookmarks() async {}

  @override
  Future<bool?> toggleBookmark(String courseId) async => false;
}

void main() {
  testWidgets('SavedCoursesScreen renders empty state', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          bookmarksProvider.overrideWith(
            (ref) => _FakeBookmarksNotifier(const BookmarksState()),
          ),
        ],
        child: const MaterialApp(home: SavedCoursesScreen()),
      ),
    );

    expect(find.text('Saved Courses'), findsOneWidget);
    expect(find.text('No Saved Courses Yet'), findsOneWidget);
  });

  testWidgets('SavedCoursesScreen renders saved course title and price',
      (tester) async {
    const item = BookmarkModel(
      id: 'b1',
      courseId: 'course-1',
      courseTitle: 'NestJS Mastery',
      coursePrice: 49.0,
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          bookmarksProvider.overrideWith(
            (ref) => _FakeBookmarksNotifier(const BookmarksState(items: [item])),
          ),
        ],
        child: const MaterialApp(home: SavedCoursesScreen()),
      ),
    );

    expect(find.text('NestJS Mastery'), findsOneWidget);
    expect(find.text('\$49.00'), findsOneWidget);
  });
}
