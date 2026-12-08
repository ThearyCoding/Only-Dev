# Only Dev — Monorepo Architecture & Claude Agent Instructions (`CLAUDE.md`)

This guide outlines architecture, infrastructure, commands, and coding conventions for AI agents and developers working on the **Only Dev** monorepo (`only_dev_app` + `only_dev_api`).

---

## 1. Quick Reference & Commands

### Backend (`only_dev_api`)
```bash
cd only_dev_api

# Install dependencies
npm install

# Start local persistent MongoDB (port 27017, stored in .mongodb_data)
npm run db:local

# Seed database with courses, real streaming videos, quizzes, categories, banners & users
npm run seed

# Run backend development server (port 4000)
npm run start:dev

# HLS media pipeline (docs/video_fast_start_plan.md, Phase 5)
npm run videos:backfill-hls   # convert existing video lessons (inline locally, no Redis needed)
npm run worker:dev            # BullMQ worker (only when MEDIA_QUEUE_DRIVER=bullmq + Redis)
npm run videos:cleanup-hls    # delete HLS versions replaced by a re-process (24 h grace)

# Run Vitest test suite
npm test

# Build production bundle
npm run build
```

### Mobile App (`only_dev_app`)
Flutter is pinned to **3.50.1 via FVM** (`only_dev_app/.fvmrc`); prefix commands with `fvm`.
```bash
cd only_dev_app

# Install dependencies
flutter pub get

# Run test suite
flutter test

# Run static analysis
flutter analyze lib/

# Run app on simulator / device. --flavor is REQUIRED (dev | uat | prod):
# Android has productFlavors, iOS has schemes dev/uat/prod + Debug|Profile|Release-<env>.
flutter run --flavor dev -t lib/main_dev.dart --dart-define-from-file=env/dev.json
```

---

## 2. Infrastructure & Endpoints

- **NestJS REST API**: `http://localhost:4000/api/v1`
- **MongoDB Local Database**: `mongodb://127.0.0.1:27017/only_dev`
- **Cloudflare R2**: Direct binary streaming upload via presigned PUT URLs (`/api/v1/storage/presigned-url`).
- **Redis Cache**: Port 6379 for fast catalog and home caching.
- **Seeded Accounts** (Password: `password123`):
  - Student: `student@onlydev.com`
  - Admin: `admin@onlydev.com`
  - Instructors: `john.doe@onlydev.com`, `sarah.connor@onlydev.com`, `alex.chen@onlydev.com`
- **Verified Streaming Videos (HTTP 200)**:
  - VideoJS Oceans 1080p MP4: `https://vjs.zencdn.net/v/oceans.mp4`
  - W3C Sintel HD Trailer MP4: `https://media.w3.org/2010/05/sintel/trailer.mp4`
  - Plyr Surf Film 720p HD MP4: `https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-720p.mp4`
  - Plyr Surf Film 576p MP4: `https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-576p.mp4`
  - Mux Adaptive HLS Stream: `https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8`
- **Video & Media Pipeline**:
  - Local patched package: `only_dev_app/packages/better_player` = upstream 1.39.0 + Only Dev patches (double-tap seek, long-press 2x, scrub preview, dark overflow sheet, feed `overlayBuilder`, pool preload recycling). See `packages/better_player/ONLY_DEV_PATCHES.md` before upgrading.
  - Local patched Android plugin: `only_dev_app/packages/better_player_android` = upstream 1.14.0 + `BufferingConfiguration` actually applied to ExoPlayer + background-audio foreground service / wake lock + textures registered on the visible engine, not Firebase's background engine (was: black video on Android) (see its `ONLY_DEV_PATCHES.md`).
  - Local patched iOS plugin: `only_dev_app/packages/better_player_ios` = upstream 1.16.0 + background audio (detaches `AVPlayerLayer` in background; needs `UIBackgroundModes: audio`).
  - Lesson background audio + "Listen only": `CourseContentNotifier` (`showNotification: true`, `toggleListenOnly()` drops HLS to the lowest level), cover in `lib/features/courses/widgets/listen_only_cover.dart`.
  - TikTok-style Feed tab: `lib/features/feed/` (uses `BetterPlayerFeed` + `BetterPlayerPool`), fed by one paged request `GET /api/v1/feed?cursor=&limit=` (`only_dev_api/src/features/feed/`, Redis `feed:sequence`, 60 s). Speed-up history and measurements: `docs/video_fast_start_plan.md`.
  - HLS pipeline: new video lessons are converted automatically (`src/features/media/`, worker image `Dockerfile.worker`, ffmpeg via `FFMPEG_PATH` / `FFPROBE_PATH`). `video.status` unset = legacy fast-start MP4 (still shown); new uploads stay out of the feed until `ready`. Re-process: `POST /api/v1/lessons/:id/video/process`.
  - Universal Image Component: Always use `AppImageWidget` / `AppCircleAvatar` (`lib/widgets/app_widgets/app_image_widget.dart`). Never call raw `CachedNetworkImage` or `Image.network` in UI widgets.
  - Native Pull-To-Refresh: Use native `RefreshIndicator` and `ScrollController` threshold pagination. Never use third-party `pull_to_refresh` packages.

---

## 3. Strict Flutter Coding Rules (`only_dev_app`)

1. **State Management — Riverpod ONLY**:
   - `package:provider` is **completely banned and removed**. Never import `package:provider`.
   - The entire app is wrapped with `ProviderScope` at `main.dart`.
   - **Feature-Scoped State over Global State**: State classes and Notifiers belonging to a specific domain (Profile, Quizzes, Courses, Cart) must live inside `lib/features/<feature>/provider/`.
   - **Lifecycle Management via `.autoDispose`**: Feature-scoped providers must use `.autoDispose` so that memory is freed when screens are destroyed.
   - **Global State Reservation**: Only truly app-wide, session-long singletons live in `lib/core/providers/` (Auth session/JWT tokens, App Theme, App Language/Locale).
2. **Decoupled MVVM (`BaseViewModel` / `BaseView`) & Zero `setState`**:
   - `BaseView<T extends BaseViewModel>` utilizes Flutter's native `ListenableBuilder` (completely decoupled from third-party provider packages).
   - **DO NOT USE `setState`**. All screen state, UI state, toggle flags, and async flows must be managed reactively via Riverpod notifiers or ViewModels.
3. **Layered Separation of Concerns**:
   - **Never call services or repositories directly in UI widgets**. UI widgets only display state and forward user events to Riverpod notifiers or ViewModels.
4. **Networking (`DioClient`)**:
   - All network calls must use the shared `DioClient` from `dioClientProvider` (`ref.read(dioClientProvider)`, or `inject(dioClientProvider)` where there is no `ref`).
   - Dependency injection is Riverpod only (`lib/di/dependency_injection.dart`; `get_it` was removed). `main` builds one app `ProviderContainer` (`createAppContainer()`) and passes it to `UncontrolledProviderScope`; tests assign `appContainer = ProviderContainer(overrides: [...])`.
   - `AuthInterceptor` automatically attaches `Authorization: Bearer <jwt_access_token>`.
   - Tokens stored in `SharedPreferences`:
     - `jwt_access_token`
     - `jwt_refresh_token`
5. **Data Models & JSON Keys (`snake_case`)**:
   - Dart properties use `camelCase`.
   - `fromMap` constructors must parse `snake_case` with fallback to `camelCase`:
     ```dart
     final accessToken = (data['access_token'] ?? data['accessToken'])?.toString();
     final refreshToken = (data['refresh_token'] ?? data['refreshToken'])?.toString();
     ```
   - `toMap` methods emit strictly `snake_case`. Never emit duplicate keys.
   - Timestamps and dates are stored as `String?`. Do not parse to `DateTime` in models.
6. **Defensive Parsing**:
   - Never use raw `int.parse()` on API color strings or dynamic values.
   - Always use `int.tryParse()` with a fallback to `GenerateColor.generateRandomColor()`.
7. **Native UI & Image Standards**:
   - Always use `AppImageWidget` and `AppCircleAvatar` (`lib/widgets/app_widgets/app_image_widget.dart`).
   - Use native `RefreshIndicator` and standard `ScrollController` listener for pagination.
8. **Application Title**:
   - App title is **Only Dev** across all platforms (iOS `CFBundleDisplayName`, Android `android:label`, macOS `PRODUCT_NAME`, Web title, `MaterialApp.title: 'Only Dev'`).

---

## 4. Strict NestJS Backend Rules (`only_dev_api`)

1. **Feature-First Architecture**:
   - Features live in `src/features/<feature>/` (`controller/`, `service/`, `schemas/`, `dto/`).
2. **API Envelope & Response Transformation**:
   - `TransformInterceptor` wraps all responses in:
     ```json
     {
       "success": true,
       "status_code": 200,
       "data": { ... },
       "timestamp": "2026-10-19T07:39:29.616Z"
     }
     ```
   - Automatically converts all response keys to `snake_case`.
3. **Authentication & Dynamic RBAC**:
   - Protected by default using `JwtAuthGuard`.
   - Mark public routes with `@Public()`.
   - Enforce granular access using `@Roles(Role.ADMIN, ...)` and `@RequirePermissions(...)`.
4. **DTO Validation**:
   - Every endpoint must use a strongly typed DTO validated with `class-validator` and `class-transformer`.
5. **Screen Aggregation Pattern**:
   - Consolidate screen data into single endpoints (e.g. `GET /api/v1/home`). Never force mobile screens to make multiple scattered API requests.

---

## 5. Pre-Commit Checklist & Test Verification

Before finishing any task, run and verify:
1. `cd only_dev_api && npm test` (all Vitest tests pass).
2. `cd ../only_dev_app && flutter test` (all Flutter tests pass).
3. `flutter analyze lib/` (0 compilation errors, 0 warnings).

