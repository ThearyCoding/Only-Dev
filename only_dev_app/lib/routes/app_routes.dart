import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../core/global_navigation.dart';
import '../di/dependency_injection.dart';
import 'package:only_dev_app/features/courses/view/course_content_screen.dart';
import 'package:only_dev_app/features/courses/view/courses_screen.dart';
import 'package:only_dev_app/features/courses/view/course_detail_screen.dart';
import 'package:only_dev_app/features/enrollments/view/my_courses_screen.dart';
import 'package:only_dev_app/features/posts/view/display_post_screen.dart';
import 'package:only_dev_app/features/common/view/error_screen.dart';
import 'package:only_dev_app/features/announcements/view/course_announcements_screen.dart';
import 'package:only_dev_app/features/bookmarks/view/saved_courses_screen.dart';
import 'package:only_dev_app/features/bundles/view/bundles_screen.dart';
import 'package:only_dev_app/features/gamification/view/leaderboard_screen.dart';
import 'package:only_dev_app/features/notifications/view/notification_preferences_screen.dart';
import 'package:only_dev_app/features/profile/view/instructor_profile_screen.dart';
import 'package:only_dev_app/features/quizzes/view/my_quiz_attempts_screen.dart';
import 'package:only_dev_app/features/certificates/view/my_certificates_screen.dart';
import 'package:only_dev_app/features/discussions/view/course_discussions_screen.dart';
import 'package:only_dev_app/features/home/view/banner_detail_screen.dart';
import 'package:only_dev_app/features/home/view/main_screen.dart';
import 'package:only_dev_app/model/banner_model.dart';
import 'package:only_dev_app/features/notifications/view/dis_enable_notification_screen.dart';
import 'package:only_dev_app/features/common/view/detail_image_screen.dart';
import 'package:only_dev_app/features/quizzes/view/quiz_page.dart';
import 'package:only_dev_app/features/quizzes/view/quiz_result_screen.dart';
import 'package:only_dev_app/features/quizzes/view/result_quiz_screen.dart';
import 'package:only_dev_app/features/quizzes/view/review_question_screen.dart';
import 'package:only_dev_app/features/search/view/search_page.dart';
import 'package:only_dev_app/features/settings/view/device_management_screen.dart';
import 'package:only_dev_app/features/settings/view/language_selection_screen.dart';
import 'package:only_dev_app/features/settings/view/setting_screen.dart';
import 'package:only_dev_app/features/profile/view/complete_info_screen.dart';
import 'package:only_dev_app/features/profile/view/update_profile_screen.dart';
import 'package:only_dev_app/features/auth/view/login_with_social_media_or_sign_up_with_email.dart';

part 'routes_path.dart';
part 'route_name.dart';

class AppRoutes {
  static final GoRouter router = GoRouter(
    initialLocation: RoutesPath.home,
    navigatorKey: navigatorKey,
    routes: [
        GoRoute(
          path: RoutesPath.reviewquestionscreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;

            if (args == null) {
              return const SizedBox();
            }

            final questions = args['questions'] as List<Map<String, dynamic>>?;
            final userAnswers = args['userAnswers'] as List<String>?;
            final correctAnswers = args['correctAnswers'] as List<String>?;
            if (questions != null &&
                userAnswers != null &&
                correctAnswers != null) {
              return ReviewQuestionScreen(
                questions: questions,
                userAnswers: userAnswers,
                correctAnswers: correctAnswers,
              );
            } else {
              return const SizedBox();
            }
          },
        ),
        GoRoute(
          path: RoutesPath.resultquizscreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;

            if (args == null) {
              return const SizedBox();
            }
            final questions = args['questions'] as List<Map<String, dynamic>>?;
            final userAnswers = args['userAnswers'] as List<String>?;
            final correctAnswers = args['correctAnswers'] as List<String>?;
            final submission = args['submission'] as Map<String, dynamic>?;
            if (questions != null &&
                userAnswers != null &&
                correctAnswers != null) {
              return ResultQuizScreen(
                questions: questions,
                userAnswers: userAnswers,
                correctAnswers: correctAnswers,
                submission: submission,
              );
            } else {
              return const SizedBox();
            }
          },
        ),
        GoRoute(
          path: RoutesPath.resultscreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;

            if (args == null) {
              return const SizedBox();
            }

            final questions = args['questions'] as List<Map<String, dynamic>>?;
            final userAnswers = args['userAnswers'] as List<String>?;
            final correctAnswers = args['correctAnswers'] as List<String>?;

            if (questions != null &&
                userAnswers != null &&
                correctAnswers != null) {
              return ResultPage(
                questions: questions,
                userAnswers: userAnswers,
                correctAnswers: correctAnswers,
              );
            } else {
              return const SizedBox();
            }
          },
        ),
        GoRoute(
          path: RoutesPath.quizscreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;
            final courseId = args?["courseId"] ?? '';
            final title = args?["title"] ?? '';
            final categoryId = args?["categoryId"] ?? '';
            final quizId = args?["quizId"]?.toString();
            return QuizPage(
              courseId: courseId,
              courseTitle: title,
              categoryId: categoryId,
              quizId: quizId,
            );
          },
        ),
        GoRoute(
          path: RoutesPath.settingscreen,
          builder: (context, state) => const SettingsScreen(),
        ),
        GoRoute(
          path: RoutesPath.deviceManagementScreen,
          name: RouteName.deviceManagementScreen,
          builder: (context, state) => const DeviceManagementScreen(),
        ),
        GoRoute(
          path: RoutesPath.postDetailsScreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;
            final postId = args?["postId"] ?? '';
            return PostDetailsScreen(postId: postId);
          },
        ),
        GoRoute(
          path: RoutesPath.myCoursesScreen,
          builder: (context, state) => const MyCoursesScreen(),
        ),
        GoRoute(
          path: RoutesPath.editProfileInformation,
          builder: (context, state) {
            return const EditProfileInformation();
          },
        ),
        GoRoute(
          path: RoutesPath.detailImageScreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;
            final imageUrl = args?['imageUrl'] as String? ?? '';
            return DetailImageScreen(imageUrl: imageUrl);
          },
        ),
        GoRoute(
          path: RoutesPath.isEnableNotifications,
          builder: (context, state) => const DisEnableNotificationScreen(),
        ),
        GoRoute(
            path: RoutesPath.searchPage,
            builder: (context, state) => const SearchPage()),
        GoRoute(
            path: RoutesPath.courseScreen,
            builder: (context, state) {
              final args = state.extra as Map<String, dynamic>?;
              final categoryId = args?['cateogoryId'] as String?;
              final title = args?['title'] as String?;
              return CoursesScreen(
                  categoryId: categoryId ?? '', title: title ?? '');
            }),
        GoRoute(
          path: RoutesPath.home,
          builder: (context, state) => const MainPage(),
        ),
        GoRoute(
          path: RoutesPath.login,
          builder: (context, state) => const LoginwithSocialMediaOrSignUpWithEmail(),
        ),
        GoRoute(
          path: RoutesPath.completeInfo,
          builder: (context, state) {
            final user = (state.extra as User?) ?? inject(firebaseAuthProvider).currentUser;
            if (user != null) {
              return CompleteInformations(user: user);
            } else {
              return const LoginwithSocialMediaOrSignUpWithEmail();
            }
          },
        ),
        GoRoute(
          path: RoutesPath.detailCourseScreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;
            final categoryId = args?['categoryId'] as String?;
            final courseId = args?['courseId'] as String?;
            if (categoryId != null && courseId != null) {
              return CourseDetailScreen(
                categoryId: categoryId,
                courseId: courseId,
              );
            } else {
              return ErrorScreen(message: state.name ?? "");
            }
          },
        ),
        GoRoute(
          path: RoutesPath.topicScreen,
          builder: (context, state) {
            final args = state.extra as Map<String, dynamic>?;
            final courseTitle = args?['title'] as String?;
            final courseId = args?['courseId'] as String?;
            final categoryId = args?['categoryId'] as String?;
            return CourseContentScreen(
              title: courseTitle,
              courseId: courseId,
              categoryId: categoryId,
            );
          },
        ),
        GoRoute(
            name: RoutesPath.languageSelectionScreen,
            path: RoutesPath.languageSelectionScreen,
            builder: (context, state) {
              return const LanguageSelectionScreen();
            }),
        GoRoute(
          path: RoutesPath.bannerDetailScreen,
          builder: (context, state) {
            final banner = state.extra as BannerModel?;
            if (banner == null) {
              return const ErrorScreen(message: 'Banner not found');
            }
            return BannerDetailScreen(banner: banner);
          },
        ),
        GoRoute(
          name: RoutesPath.myCertificatesScreen,
          path: RoutesPath.myCertificatesScreen,
          builder: (context, state) => const MyCertificatesScreen(),
        ),
        GoRoute(
          name: RoutesPath.savedCoursesScreen,
          path: RoutesPath.savedCoursesScreen,
          builder: (context, state) => const SavedCoursesScreen(),
        ),
        GoRoute(
          name: RoutesPath.myQuizAttemptsScreen,
          path: RoutesPath.myQuizAttemptsScreen,
          builder: (context, state) => const MyQuizAttemptsScreen(),
        ),
        GoRoute(
          name: RoutesPath.leaderboardScreen,
          path: RoutesPath.leaderboardScreen,
          builder: (context, state) => const LeaderboardScreen(),
        ),
        GoRoute(
          name: RoutesPath.notificationPreferencesScreen,
          path: RoutesPath.notificationPreferencesScreen,
          builder: (context, state) => const NotificationPreferencesScreen(),
        ),
        GoRoute(
          name: RoutesPath.bundlesScreen,
          path: RoutesPath.bundlesScreen,
          builder: (context, state) => const BundlesScreen(),
        ),
        GoRoute(
          name: RoutesPath.instructorProfileScreen,
          path: '${RoutesPath.instructorProfileScreen}/:id',
          builder: (context, state) {
            final id = state.pathParameters['id'] ?? '';
            return InstructorProfileScreen(instructorId: id);
          },
        ),
        GoRoute(
          name: RoutesPath.courseAnnouncementsScreen,
          path: '${RoutesPath.courseAnnouncementsScreen}/:courseId',
          builder: (context, state) {
            final courseId = state.pathParameters['courseId'] ?? '';
            final title = state.extra as String?;
            return CourseAnnouncementsScreen(
              courseId: courseId,
              courseTitle: title,
            );
          },
        ),
        GoRoute(
          name: RoutesPath.courseDiscussionsScreen,
          path: '${RoutesPath.courseDiscussionsScreen}/:courseId',
          builder: (context, state) {
            final courseId = state.pathParameters['courseId'] ?? '';
            final lessonId = state.uri.queryParameters['lessonId'];
            final title = state.extra as String?;
            return CourseDiscussionsScreen(
              courseId: courseId,
              courseTitle: title,
              lessonId: lessonId,
            );
          },
        ),
      ],
      errorBuilder: (context, state) => ErrorScreen(message: state.name ?? ""),
  );

  static GoRouter getRouter() => router;
}
