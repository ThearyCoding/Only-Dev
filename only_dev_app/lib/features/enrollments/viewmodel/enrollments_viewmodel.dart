import 'dart:io';

import 'package:path_provider/path_provider.dart';
import 'package:only_dev_app/core/viewmodel/base_viewmodel.dart';
import 'package:only_dev_app/data/models/models.dart';
import 'package:only_dev_app/data/repositories/enrollment_repository.dart';

class EnrollmentsViewModel extends BaseViewModel {
  final EnrollmentRepository _enrollmentRepository;

  List<EnrollmentModel> _enrollments = [];
  List<EnrollmentModel> get enrollments => _enrollments;

  List<EnrollmentModel> get ongoingEnrollments =>
      _enrollments.where((e) => !e.isCompleted && e.percentComplete < 100).toList();

  List<EnrollmentModel> get completedEnrollments =>
      _enrollments.where((e) => e.isCompleted || e.percentComplete >= 100).toList();

  /// Folder that holds downloaded lesson videos (`*.mp4`). Injectable for
  /// tests; defaults to the app support directory.
  final Future<String> Function() _downloadsDirectory;

  Set<String> _downloadedVideos = {};

  /// File names of downloaded videos, e.g. `lesson-12.mp4`.
  Set<String> get downloadedVideos => Set.unmodifiable(_downloadedVideos);

  EnrollmentsViewModel(
    this._enrollmentRepository, {
    Future<String> Function()? downloadsDirectory,
  }) : _downloadsDirectory = downloadsDirectory ?? _defaultDownloadsDirectory;

  static Future<String> _defaultDownloadsDirectory() async =>
      (await getApplicationSupportDirectory()).path;

  /// Reads the downloaded videos from disk. Failures leave the list empty.
  Future<void> loadDownloadedVideos() async {
    Set<String> found = {};
    try {
      final directory = Directory(await _downloadsDirectory());
      if (await directory.exists()) {
        found = await directory
            .list()
            .where((entity) => entity is File && entity.path.endsWith('.mp4'))
            .map((entity) => entity.uri.pathSegments.last)
            .toSet();
      }
    } catch (_) {}
    _downloadedVideos = found;
    notifyListeners();
  }

  /// Deletes one downloaded video by file name, then refreshes the list.
  Future<void> deleteDownloadedVideo(String fileName) async {
    try {
      final file = File('${await _downloadsDirectory()}/$fileName');
      if (await file.exists()) {
        await file.delete();
      }
    } catch (_) {}
    await loadDownloadedVideos();
  }

  Future<void> fetchMyEnrollments() async {
    setBusy(true);
    try {
      final results = await _enrollmentRepository.getMyEnrollments();
      _enrollments = results;
      setViewState(ViewState.success);
    } catch (e) {
      setError(e.toString());
    } finally {
      setBusy(false);
    }
  }

  Future<void> updatePlaybackProgress({
    required String courseId,
    required String lessonId,
    int? positionSeconds,
    bool? markCompleted,
  }) async {
    try {
      await _enrollmentRepository.updateProgress(
        courseId,
        lessonId,
        positionSeconds: positionSeconds,
        markCompleted: markCompleted,
      );

      // Locally refresh enrollment progress state
      fetchMyEnrollments();
    } catch (e) {
      // Background progress sync failure handled gracefully
    }
  }
}
