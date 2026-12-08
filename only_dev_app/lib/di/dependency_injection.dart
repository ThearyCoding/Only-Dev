import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/viewmodel/base_viewmodel.dart';
import '../messaging/local_notification_service.dart';
import '../service/firebase/auth_service_google.dart';
import '../service/local/course_cache_service.dart';
import '../service/shared/shared_preferences_service.dart';
import '../service/api/dio_client.dart';
import '../data/datasources/course_remote_data_source.dart';
import '../data/datasources/feed_remote_data_source.dart';
import '../data/datasources/enrollment_remote_data_source.dart';
import '../data/datasources/auth_remote_data_source.dart';
import '../data/datasources/storage_remote_data_source.dart';
import '../data/datasources/user_remote_data_source.dart';
import '../data/datasources/quiz_remote_data_source.dart';
import '../data/datasources/device_remote_data_source.dart';
import '../data/repositories/course_repository.dart';
import '../data/repositories/feed_repository.dart';
import '../data/repositories/enrollment_repository.dart';
import '../data/repositories/auth_repository.dart';
import '../data/repositories/storage_repository.dart';
import '../data/repositories/user_repository.dart';
import '../data/repositories/quiz_repository.dart';
import '../data/repositories/post_repository.dart';
import '../data/repositories/device_repository.dart';
import '../features/courses/viewmodel/courses_viewmodel.dart';
import '../features/courses/viewmodel/course_detail_viewmodel.dart';
import '../features/enrollments/viewmodel/enrollments_viewmodel.dart';
import '../features/auth/viewmodel/auth_viewmodel.dart';
import '../features/home/datasource/home_remote_data_source.dart';
import '../features/home/repository/home_repository.dart';
import '../features/home/viewmodel/home_viewmodel.dart';

// =============================================================================
// Dependency injection with Riverpod (replaces get_it).
//
// Every app-wide dependency is a Riverpod `Provider`. Widgets and notifiers
// read them through `ref`. Plain classes (services, utils, ChangeNotifiers
// created outside Riverpod) use [inject], which reads the single app
// [ProviderContainer] that `main` hands to `UncontrolledProviderScope`.
// Tests replace dependencies with `appContainer = ProviderContainer(overrides: …)`.
// =============================================================================

ProviderContainer? _appContainer;

/// The container behind the app's `UncontrolledProviderScope`.
/// Tests may assign their own (with overrides); a bare one is created lazily.
ProviderContainer get appContainer => _appContainer ??= ProviderContainer();
set appContainer(ProviderContainer container) => _appContainer = container;

/// Reads a dependency from [appContainer] (for code without a `ref`).
T inject<T>(ProviderListenable<T> provider) => appContainer.read(provider);

/// Whether [provider] can be built, e.g. false in tests when Firebase is not
/// initialized or SharedPreferences was not provided (was `isRegistered`).
bool isAvailable(ProviderListenable<Object?> provider) {
  try {
    appContainer.read(provider);
    return true;
  } catch (_) {
    return false;
  }
}

/// Creates the app container: call once in `main` before `runApp`.
Future<ProviderContainer> createAppContainer() async {
  final prefs = await SharedPreferences.getInstance();
  final container = ProviderContainer(
    overrides: [sharedPreferencesProvider.overrideWithValue(prefs)],
  );
  appContainer = container;
  return container;
}

T _requireFirebase<T>(T Function() create) {
  if (Firebase.apps.isEmpty) {
    throw StateError('Firebase is not initialized');
  }
  return create();
}

// ---------------------------------------------------------------- platform

/// Provided by [createAppContainer] (or a test override).
final sharedPreferencesProvider = Provider<SharedPreferences>(
  (ref) => throw StateError('SharedPreferences not provided'),
);

final firebaseAuthProvider = Provider<FirebaseAuth>(
  (ref) => _requireFirebase(() => FirebaseAuth.instance),
);

final dioClientProvider = Provider<DioClient>(
  (ref) => DioClient(ref.watch(sharedPreferencesProvider)),
);

// ------------------------------------------------------------- data sources

final courseRemoteDataSourceProvider = Provider<CourseRemoteDataSource>(
    (ref) => CourseRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final feedRemoteDataSourceProvider = Provider<FeedRemoteDataSource>(
    (ref) => FeedRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final enrollmentRemoteDataSourceProvider = Provider<EnrollmentRemoteDataSource>(
    (ref) => EnrollmentRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final authRemoteDataSourceProvider = Provider<AuthRemoteDataSource>(
    (ref) => AuthRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final homeRemoteDataSourceProvider = Provider<HomeRemoteDataSource>(
    (ref) => HomeRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final storageRemoteDataSourceProvider = Provider<StorageRemoteDataSource>(
    (ref) => StorageRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final userRemoteDataSourceProvider = Provider<UserRemoteDataSource>(
    (ref) => UserRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final quizRemoteDataSourceProvider = Provider<QuizRemoteDataSource>(
    (ref) => QuizRemoteDataSourceImpl(ref.watch(dioClientProvider)));
final deviceRemoteDataSourceProvider = Provider<DeviceRemoteDataSource>(
    (ref) => DeviceRemoteDataSourceImpl(ref.watch(dioClientProvider)));

final courseCacheServiceProvider =
    Provider<CourseCacheService>((ref) => SqfliteCourseCacheService());

// ------------------------------------------------------------- repositories

final courseRepositoryProvider = Provider<CourseRepository>(
  (ref) => CourseRepositoryImpl(
    ref.watch(courseRemoteDataSourceProvider),
    ref.watch(courseCacheServiceProvider),
  ),
);
final feedRepositoryProvider = Provider<FeedRepository>(
    (ref) => FeedRepositoryImpl(ref.watch(feedRemoteDataSourceProvider)));
final enrollmentRepositoryProvider = Provider<EnrollmentRepository>((ref) =>
    EnrollmentRepositoryImpl(ref.watch(enrollmentRemoteDataSourceProvider)));
final authRepositoryProvider = Provider<AuthRepository>(
    (ref) => AuthRepositoryImpl(ref.watch(authRemoteDataSourceProvider)));
final homeRepositoryProvider = Provider<HomeRepository>(
    (ref) => HomeRepositoryImpl(ref.watch(homeRemoteDataSourceProvider)));
final storageRepositoryProvider = Provider<StorageRepository>(
    (ref) => StorageRepositoryImpl(ref.watch(storageRemoteDataSourceProvider)));
final userRepositoryProvider = Provider<UserRepository>(
    (ref) => UserRepositoryImpl(ref.watch(userRemoteDataSourceProvider)));
final quizRepositoryProvider = Provider<QuizRepository>(
    (ref) => QuizRepositoryImpl(ref.watch(quizRemoteDataSourceProvider)));
final postRepositoryProvider =
    Provider<PostRepository>((ref) => PostRepositoryImpl());
final deviceRepositoryProvider = Provider<DeviceRepository>(
    (ref) => DeviceRepositoryImpl(ref.watch(deviceRemoteDataSourceProvider)));

// ----------------------------------------------------------------- services

final authServiceGoogleProvider = Provider<AuthServiceGoogle>(
  (ref) {
    ref.watch(firebaseAuthProvider); // needs Firebase
    return AuthServiceGoogle();
  },
);
final sharedPreferencesServiceProvider =
    Provider<SharedPreferencesService>((ref) => SharedPreferencesService());
final localNotificationServiceProvider =
    Provider<LocalNotificationService>((ref) => LocalNotificationService());

// --------------------------------------------------------------- viewmodels
// `BaseView<T>` needs a fresh view model per screen, so these provide
// factories (override them in tests to inject fakes).

final coursesViewModelFactoryProvider = Provider<CoursesViewModel Function()>(
    (ref) => () => CoursesViewModel(ref.read(courseRepositoryProvider)));
final courseDetailViewModelFactoryProvider =
    Provider<CourseDetailViewModel Function()>(
        (ref) => () => CourseDetailViewModel(
              ref.read(courseRepositoryProvider),
              ref.read(enrollmentRepositoryProvider),
            ));
final enrollmentsViewModelFactoryProvider =
    Provider<EnrollmentsViewModel Function()>((ref) =>
        () => EnrollmentsViewModel(ref.read(enrollmentRepositoryProvider)));
final authViewModelFactoryProvider = Provider<AuthViewModel Function()>(
    (ref) => () => AuthViewModel(ref.read(authRepositoryProvider)));
final homeViewModelFactoryProvider = Provider<HomeViewModel Function()>(
    (ref) => () => HomeViewModel(ref.read(homeRepositoryProvider)));

/// New view model of type [T] for `BaseView<T>`.
T createViewModel<T extends BaseViewModel>() {
  final Object factory = switch (T) {
    const (CoursesViewModel) => inject(coursesViewModelFactoryProvider),
    const (CourseDetailViewModel) =>
      inject(courseDetailViewModelFactoryProvider),
    const (EnrollmentsViewModel) => inject(enrollmentsViewModelFactoryProvider),
    const (AuthViewModel) => inject(authViewModelFactoryProvider),
    const (HomeViewModel) => inject(homeViewModelFactoryProvider),
    _ => throw ArgumentError('No view model factory for $T'),
  };
  return (factory as T Function())();
}
