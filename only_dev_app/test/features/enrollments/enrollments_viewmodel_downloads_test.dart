import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/enrollment_repository.dart';
import 'package:only_dev_app/features/enrollments/viewmodel/enrollments_viewmodel.dart';

class _FakeEnrollmentRepository implements EnrollmentRepository {
  @override
  Future<List<EnrollmentModel>> getMyEnrollments() async => [];

  @override
  Future<bool> checkEnrollment(String courseId) async => false;

  @override
  Future<EnrollmentModel> enroll(String courseId,
          {String enrollmentType = 'free', String? couponCode}) =>
      throw UnimplementedError();

  @override
  Future<void> updateProgress(String courseId, String lessonId,
      {int? positionSeconds, bool? markCompleted}) async {}
}

void main() {
  late Directory dir;
  late EnrollmentsViewModel model;

  setUp(() async {
    dir = await Directory.systemTemp.createTemp('downloads_test');
    model = EnrollmentsViewModel(
      _FakeEnrollmentRepository(),
      downloadsDirectory: () async => dir.path,
    );
  });

  tearDown(() async {
    model.dispose();
    if (await dir.exists()) await dir.delete(recursive: true);
  });

  test('lists only .mp4 files and notifies listeners', () async {
    File('${dir.path}/lesson-1.mp4').writeAsStringSync('x');
    File('${dir.path}/lesson-2.mp4').writeAsStringSync('x');
    File('${dir.path}/notes.txt').writeAsStringSync('x');
    Directory('${dir.path}/folder.mp4').createSync();

    var notified = 0;
    model.addListener(() => notified++);
    await model.loadDownloadedVideos();

    expect(model.downloadedVideos, {'lesson-1.mp4', 'lesson-2.mp4'});
    expect(notified, greaterThan(0));
  });

  test('missing folder gives an empty list', () async {
    await dir.delete(recursive: true);
    await model.loadDownloadedVideos();
    expect(model.downloadedVideos, isEmpty);
  });

  test('delete removes the file and refreshes the list', () async {
    final file = File('${dir.path}/lesson-1.mp4')..writeAsStringSync('x');
    await model.loadDownloadedVideos();
    expect(model.downloadedVideos, contains('lesson-1.mp4'));

    await model.deleteDownloadedVideo('lesson-1.mp4');

    expect(file.existsSync(), isFalse);
    expect(model.downloadedVideos, isEmpty);
  });

  test('downloadedVideos cannot be modified from outside', () async {
    await model.loadDownloadedVideos();
    expect(() => model.downloadedVideos.add('x.mp4'), throwsUnsupportedError);
  });

  test('deleting a non-existent file does not throw and keeps existing files',
      () async {
    File('${dir.path}/keep-me.mp4').writeAsStringSync('x');
    await model.loadDownloadedVideos();
    await model.deleteDownloadedVideo('missing.mp4');
    expect(model.downloadedVideos, {'keep-me.mp4'});
  });
}
