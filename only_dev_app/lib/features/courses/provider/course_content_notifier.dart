import 'package:flutter/scheduler.dart';
import 'dart:developer';
import 'package:better_player/better_player.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/data/repositories/course_repository.dart';
import 'package:only_dev_app/data/repositories/enrollment_repository.dart';
import 'package:only_dev_app/data/repositories/quiz_repository.dart';
import 'package:only_dev_app/features/courses/widgets/lesson_video_poster.dart';
import 'package:only_dev_app/features/courses/widgets/listen_only_cover.dart';
import 'package:only_dev_app/model/lecture_model.dart';
import 'package:only_dev_app/model/section_model.dart';
import 'package:only_dev_app/service/shared/shared_preferences_service.dart';
import 'package:only_dev_app/utils/app_toast_utils.dart';
import 'package:only_dev_app/utils/configuration_better_player.dart';

class CourseContentParams {
  final String courseId;
  final String categoryId;

  const CourseContentParams({
    required this.courseId,
    required this.categoryId,
  });

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CourseContentParams &&
          runtimeType == other.runtimeType &&
          courseId == other.courseId &&
          categoryId == other.categoryId;

  @override
  int get hashCode => courseId.hashCode ^ categoryId.hashCode;
}

class CourseContentState {
  final bool isLoading;
  final String? errorMessage;
  final List<Section> sections;
  final Lecture? currentLecture;
  final Section? currentSection;
  final String selectedLectureId;
  final int selectedSectionIndex;
  final int selectedLectureIndex;
  final BetterPlayerController? betterPlayerController;
  final bool isPanelOpen;
  final int activeTabIndex;
  final int totalQuestions;
  final List<Map<String, dynamic>> quizzes;
  final bool loadingQuestions;
  final Set<String> downloadedVideos;

  /// "Listen only": the video is hidden behind the course cover and HLS
  /// lessons drop to their lowest quality to save data.
  final bool isListenOnly;

  /// Shown on the lock screen / notification controls and the listen-only cover.
  final String courseTitle;
  final String courseImageUrl;
  final String instructorName;

  const CourseContentState({
    this.isLoading = true,
    this.errorMessage,
    this.sections = const [],
    this.currentLecture,
    this.currentSection,
    this.selectedLectureId = '',
    this.selectedSectionIndex = 0,
    this.selectedLectureIndex = 0,
    this.betterPlayerController,
    this.isPanelOpen = false,
    this.activeTabIndex = 0,
    this.totalQuestions = 0,
    this.quizzes = const [],
    this.loadingQuestions = false,
    this.downloadedVideos = const {},
    this.isListenOnly = false,
    this.courseTitle = '',
    this.courseImageUrl = '',
    this.instructorName = '',
  });

  CourseContentState copyWith({
    bool? isLoading,
    String? errorMessage,
    List<Section>? sections,
    Lecture? currentLecture,
    Section? currentSection,
    String? selectedLectureId,
    int? selectedSectionIndex,
    int? selectedLectureIndex,
    BetterPlayerController? betterPlayerController,
    bool clearPlayerController = false,
    bool? isPanelOpen,
    int? activeTabIndex,
    int? totalQuestions,
    List<Map<String, dynamic>>? quizzes,
    bool? loadingQuestions,
    Set<String>? downloadedVideos,
    bool? isListenOnly,
    String? courseTitle,
    String? courseImageUrl,
    String? instructorName,
  }) {
    return CourseContentState(
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage,
      sections: sections ?? this.sections,
      currentLecture: currentLecture ?? this.currentLecture,
      currentSection: currentSection ?? this.currentSection,
      selectedLectureId: selectedLectureId ?? this.selectedLectureId,
      selectedSectionIndex: selectedSectionIndex ?? this.selectedSectionIndex,
      selectedLectureIndex: selectedLectureIndex ?? this.selectedLectureIndex,
      betterPlayerController: clearPlayerController
          ? null
          : (betterPlayerController ?? this.betterPlayerController),
      isPanelOpen: isPanelOpen ?? this.isPanelOpen,
      activeTabIndex: activeTabIndex ?? this.activeTabIndex,
      totalQuestions: totalQuestions ?? this.totalQuestions,
      quizzes: quizzes ?? this.quizzes,
      loadingQuestions: loadingQuestions ?? this.loadingQuestions,
      downloadedVideos: downloadedVideos ?? this.downloadedVideos,
      isListenOnly: isListenOnly ?? this.isListenOnly,
      courseTitle: courseTitle ?? this.courseTitle,
      courseImageUrl: courseImageUrl ?? this.courseImageUrl,
      instructorName: instructorName ?? this.instructorName,
    );
  }
}

class CourseContentNotifier extends StateNotifier<CourseContentState> {
  final CourseRepository _courseRepository;
  final EnrollmentRepository _enrollmentRepository;
  final QuizRepository _quizRepository;
  final SharedPreferencesService _sharedPreferencesService;
  final String courseId;
  final String categoryId;

  CourseContentNotifier({
    required CourseRepository courseRepository,
    required EnrollmentRepository enrollmentRepository,
    required QuizRepository quizRepository,
    required SharedPreferencesService sharedPreferencesService,
    required this.courseId,
    required this.categoryId,
  })  : _courseRepository = courseRepository,
        _enrollmentRepository = enrollmentRepository,
        _quizRepository = quizRepository,
        _sharedPreferencesService = sharedPreferencesService,
        super(const CourseContentState());

  Future<void> initialize() async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final course = await _courseRepository.getCourseById(courseId);
      final sections = course.sections ?? [];
      state = state.copyWith(
        courseTitle: course.title,
        courseImageUrl: course.imageUrl,
        instructorName: course.instructor?.fullName ?? '',
      );

      if (sections.isEmpty) {
        state = state.copyWith(isLoading: false, sections: []);
        return;
      }

      int sectionIdx = 0;
      int lectureIdx = 0;

      final savedProgress =
          await _sharedPreferencesService.getSectionExpanded(courseId);
      if (savedProgress != null) {
        final sIdx = savedProgress['sectionIndex'] as int?;
        final lIdx = savedProgress['lectureIndex'] as int?;
        if (sIdx != null && sIdx >= 0 && sIdx < sections.length) {
          sectionIdx = sIdx;
        }
        if (lIdx != null &&
            lIdx >= 0 &&
            lIdx < sections[sectionIdx].lectures.length) {
          lectureIdx = lIdx;
        }
      }

      var targetSection = sections[sectionIdx];
      Lecture? targetLecture;

      if (targetSection.lectures.isNotEmpty &&
          lectureIdx < targetSection.lectures.length) {
        targetLecture = targetSection.lectures[lectureIdx];
      }

      // If initial target lecture has no valid video, scan for first playable lecture
      if (targetLecture == null || targetLecture.videoUrl.trim().isEmpty) {
        for (int s = 0; s < sections.length; s++) {
          final l = sections[s]
              .lectures
              .where((lec) => lec.videoUrl.trim().isNotEmpty)
              .firstOrNull;
          if (l != null) {
            sectionIdx = s;
            targetSection = sections[s];
            lectureIdx = targetSection.lectures.indexOf(l);
            targetLecture = l;
            break;
          }
        }
      }

      state = state.copyWith(
        isLoading: false,
        sections: sections,
        currentSection: targetSection,
        selectedSectionIndex: sectionIdx,
        selectedLectureIndex: lectureIdx,
        selectedLectureId: targetLecture?.id ?? '',
        currentLecture: targetLecture,
      );

      if (targetLecture != null && targetLecture.videoUrl.trim().isNotEmpty) {
        await playLecture(targetLecture, targetSection, autoPlay: true);
      }
    } catch (e) {
      log('CourseContentNotifier initialize error: $e');
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
    }
  }

  Future<void> playLecture(
    Lecture lecture,
    Section section, {
    bool autoPlay = true,
  }) async {
    if (state.selectedLectureId == lecture.id &&
        state.betterPlayerController != null) {
      return;
    }

    if (lecture.videoUrl.trim().isEmpty) {
      AppToastUtils.warning('This lecture has no streaming video.');
      return;
    }

    // Don't dispose the current controller yet: we await below, and the
    // player widget may rebuild with it in the meantime ("PlayerEngineController
    // was used after being disposed"). Pause now, dispose after the swap.
    final previousController = state.betterPlayerController;
    try {
      previousController?.pause();
    } catch (_) {}

    final sectionIdx = state.sections.indexOf(section);
    final lectureIdx = section.lectures.indexOf(lecture);

    int startPosition = 0;
    try {
      final progress = await _sharedPreferencesService
          .getSavedVideoProgress(lecture.videoUrl, lectureId: lecture.id);
      startPosition = (progress?['position'] as int?) ?? 0;
      if (startPosition < 0 ||
          (lecture.videoDuration > 0 && startPosition > lecture.videoDuration)) {
        startPosition = 0;
      }
    } catch (_) {}

    // Background audio: keep playing when the app goes to the background or
    // the screen locks, with play/pause on the lock screen and in the
    // notification. `showNotification: true` also turns off the player's own
    // pause-on-background; the native side keeps the audio alive (iOS
    // `UIBackgroundModes: audio`, Android foreground media service).
    final playerConfig = configurationBetterPlayer(
      startPosition * 1000,
      handleLifecycle: false,
      overlay: ListenOnlyCover(
        params: CourseContentParams(courseId: courseId, categoryId: categoryId),
      ),
    );

    final videoUrl = lecture.videoUrl.trim();
    final dataSource = PlayerDataSource(
      DataSourceType.network,
      videoUrl,
      videoFormat: isHlsVideoUrl(videoUrl) ? VideoFormat.hls : null,
      bufferingConfiguration: lessonBufferingConfiguration,
      // Lesson (or course) image + spinner until the first frame, not black.
      placeholder: LessonVideoPoster(
        imageUrl: lecture.thumbnailUrl.isNotEmpty
            ? lecture.thumbnailUrl
            : state.courseImageUrl,
      ),
      cacheConfiguration: cacheConfiguration(videoUrl),
      notificationConfiguration: NotificationConfiguration(
        showNotification: true,
        title: lecture.title,
        author: state.courseTitle.isNotEmpty
            ? state.courseTitle
            : (state.instructorName.isNotEmpty ? state.instructorName : null),
        imageUrl: state.courseImageUrl.isNotEmpty ? state.courseImageUrl : null,
        activityName: 'MainActivity',
      ),
    );

    final controller = BetterPlayerController(
      playerConfig,
      betterPlayerDataSource: dataSource,
    );

    controller.addEventsListener((PlayerEvent event) {
      if (event.betterPlayerEventType == PlayerEventType.initialized &&
          state.isListenOnly) {
        _applyListenOnlyQuality(controller, true);
      }
      if (event.betterPlayerEventType == PlayerEventType.progress) {
        final positionSec =
            controller.videoPlayerValue?.position.inSeconds ?? 0;
        final durationSec =
            controller.videoPlayerValue?.duration?.inSeconds ?? 0;

        if (positionSec > 0) {
          _sharedPreferencesService.saveVideoProgress(
            lecture.videoUrl,
            section.id,
            sectionIdx >= 0 ? sectionIdx : 0,
            lecture.id,
            lectureIdx >= 0 ? lectureIdx : 0,
            positionSec,
            durationSec,
            courseId,
          );

          _enrollmentRepository
              .updateProgress(
                courseId,
                lecture.id,
                positionSeconds: positionSec,
                markCompleted:
                    durationSec > 0 && positionSec >= (durationSec * 0.9),
              )
              .catchError((_) {});
        }
      } else if (event.betterPlayerEventType ==
          PlayerEventType.finished) {
        _enrollmentRepository
            .updateProgress(
              courseId,
              lecture.id,
              markCompleted: true,
            )
            .catchError((_) {});
        _playNextLecture();
      }
    });

    await _sharedPreferencesService.saveSectionExpanded(
      courseId,
      section.id,
      sectionIdx >= 0 ? sectionIdx : 0,
      lecture.id,
      lectureIdx >= 0 ? lectureIdx : 0,
    );

    state = state.copyWith(
      currentLecture: lecture,
      currentSection: section,
      selectedLectureId: lecture.id,
      selectedSectionIndex: sectionIdx >= 0 ? sectionIdx : 0,
      selectedLectureIndex: lectureIdx >= 0 ? lectureIdx : 0,
      betterPlayerController: controller,
    );

    // The old BetterPlayer widget (keyed by lecture id) is replaced on the next
    // frame and normally disposes its controller itself; this is a safety net
    // (dispose is idempotent).
    if (previousController != null) {
      SchedulerBinding.instance.addPostFrameCallback((_) {
        try {
          previousController.dispose();
        } catch (_) {}
      });
      SchedulerBinding.instance.scheduleFrame();
    }
  }

  void _playNextLecture() {
    final curSecIdx = state.selectedSectionIndex;
    final curLecIdx = state.selectedLectureIndex;
    final sections = state.sections;

    if (curSecIdx < sections.length) {
      final currentSection = sections[curSecIdx];
      if (curLecIdx + 1 < currentSection.lectures.length) {
        final nextLecture = currentSection.lectures[curLecIdx + 1];
        playLecture(nextLecture, currentSection);
        return;
      }

      if (curSecIdx + 1 < sections.length) {
        final nextSection = sections[curSecIdx + 1];
        if (nextSection.lectures.isNotEmpty) {
          final nextLecture = nextSection.lectures.first;
          playLecture(nextLecture, nextSection);
        }
      }
    }
  }

  Future<void> fetchTotalQuestions() async {
    if (state.quizzes.isNotEmpty || state.loadingQuestions) return;
    state = state.copyWith(loadingQuestions: true);
    try {
      final fetchedQuizzes = await _quizRepository.getQuizzesByCourse(courseId);
      int count = 0;
      for (final quiz in fetchedQuizzes) {
        final questions = quiz['questions'] as List? ?? [];
        count += questions.length;
      }
      state = state.copyWith(
        totalQuestions: count,
        quizzes: fetchedQuizzes,
        loadingQuestions: false,
      );
    } catch (_) {
      state = state.copyWith(loadingQuestions: false);
    }
  }

  /// Turns "Listen only" on or off for the current and following lessons.
  void toggleListenOnly() {
    final enabled = !state.isListenOnly;
    state = state.copyWith(isListenOnly: enabled);
    final controller = state.betterPlayerController;
    if (controller != null) {
      _applyListenOnlyQuality(controller, enabled);
    }
  }

  /// HLS lessons carry the same audio in every quality level, so listen-only
  /// mode switches to the lowest one (least data, same sound). Turning it off
  /// goes back to automatic quality. MP4 lessons have no levels: no-op.
  void _applyListenOnlyQuality(
    BetterPlayerController controller,
    bool listenOnly,
  ) {
    try {
      if (!listenOnly) {
        if (controller.betterPlayerAsmsTrack != null) {
          controller.setTrack(PlayerAsmsTrack.defaultTrack());
        }
        return;
      }
      final lowest = lowestQualityTrack(controller.betterPlayerAsmsTracks);
      if (lowest != null) {
        controller.setTrack(lowest);
      }
    } catch (e) {
      log('Listen-only quality switch skipped: $e');
    }
  }

  void setPanelOpen(bool open) {
    state = state.copyWith(isPanelOpen: open);
    if (open) {
      state.betterPlayerController?.pause();
    } else {
      state.betterPlayerController?.play();
    }
  }

  void setActiveTab(int index) {
    state = state.copyWith(activeTabIndex: index);
    if (index == 1) {
      fetchTotalQuestions();
    }
  }

  @override
  void dispose() {
    try {
      state.betterPlayerController?.dispose();
    } catch (_) {}
    super.dispose();
  }
}

/// The HLS level with the lowest bitrate (or height when no bitrate is
/// given), ignoring the "auto" placeholder. Null when there are no levels.
PlayerAsmsTrack? lowestQualityTrack(List<PlayerAsmsTrack> tracks) {
  int score(PlayerAsmsTrack t) {
    final bitrate = t.bitrate ?? 0;
    if (bitrate > 0) return bitrate;
    return (t.height ?? 0) * 1000;
  }

  final real = tracks.where((t) => score(t) > 0).toList();
  if (real.isEmpty) return null;
  real.sort((a, b) => score(a).compareTo(score(b)));
  return real.first;
}
