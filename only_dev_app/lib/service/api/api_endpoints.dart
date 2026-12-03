import '../../core/config/app_config.dart';

class ApiEndpoints {
  /// Base API URL dynamically provided by the active AppConfig environment
  static String get baseUrl => AppConfig.instance.apiBaseUrl;

  // Screen-Aggregated BFF Endpoints (Single Screen = Single Endpoint)
  static const String home = '/home';

  // Auth
  static const String login = '/auth/login';
  static const String register = '/auth/register';
  static const String socialAuth = '/auth/social';
  static const String refreshToken = '/auth/refresh';
  static const String me = '/auth/me';

  // Users
  static const String users = '/users';
  static const String userProfile = '/users/me';

  // Devices (Multi-Device Sessions & FCM)
  static const String devices = '/devices';
  static const String registerDevice = '/devices/register';
  static String unregisterDevice(String deviceId) => '/devices/$deviceId';

  // Roles (Dynamic RBAC)
  static const String roles = '/roles';
  static const String availablePermissions = '/roles/permissions/available';

  // Courses
  static const String courses = '/courses';
  static const String feed = '/feed';
  static String courseDetail(String id) => '/courses/get-detail/$id';
  static String courseSections(String id) => '/courses/$id/sections';
  static String sectionLessons(String sectionId) => '/courses/sections/$sectionId/lessons';

  // Enrollments
  static const String enrollments = '/enrollments';
  static const String myCourses = '/enrollments/my-courses';
  static String checkEnrollment(String courseId) => '/enrollments/check/$courseId';
  static String courseProgress(String courseId) => '/enrollments/progress/$courseId';

  // Quizzes
  static const String quizzes = '/quizzes';
  static String quizDetail(String id) => '/quizzes/$id';
  static String submitQuiz(String id) => '/quizzes/$id/submit';
  static String quizAttempts(String id) => '/quizzes/$id/attempts';
  static String quizzesByCourse(String courseId) => '/quizzes/course/$courseId';

  // Storage (Cloudflare R2)
  static const String presign = '/storage/presign';

  // Reviews
  static String courseReviews(String courseId) => '/reviews/course/$courseId';

  // Certificates
  static const String myCertificates = '/certificates/my';
  static String claimCertificate(String courseId) =>
      '/certificates/claim/$courseId';

  // Discussions (Q&A)
  static String courseDiscussions(String courseId, {String? lessonId}) {
    if (lessonId != null && lessonId.isNotEmpty) {
      return '/discussions/course/$courseId?lessonId=$lessonId';
    }
    return '/discussions/course/$courseId';
  }
  static const String discussions = '/discussions';
  static String replyDiscussion(String id) => '/discussions/$id/reply';
  static String resolveDiscussion(String id) => '/discussions/$id/resolve';

  // Coupons
  static const String validateCoupon = '/coupons/validate';

  // Bookmarks / Wishlist
  static const String myBookmarks = '/bookmarks/my';
  static String toggleBookmark(String courseId) => '/bookmarks/$courseId/toggle';

  // Announcements
  static String courseAnnouncements(String courseId) =>
      '/announcements/course/$courseId';

  // Quiz Attempts
  static const String myQuizAttempts = '/quizzes/attempts/my';

  // Gamification (Streaks & Badges)
  static const String myGamification = '/gamification/my';
  static const String gamificationLeaderboard = '/gamification/leaderboard';

  // Instructor Public Profile
  static String instructorProfile(String id) => '/users/instructors/$id';

  // Notification Preferences
  static const String notificationPreferences =
      '/users/me/notification-preferences';

  // Course Bundles
  static const String bundles = '/bundles';
  static String enrollBundle(String id) => '/bundles/$id/enroll';

  // Payments
  static const String createPaymentIntent = '/payments/intent';
}

