import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/features/gamification/widgets/learning_streak_card.dart';
import 'package:flutter_easyloading/flutter_easyloading.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/features/profile/widgets/profile_header_card.dart';
import 'package:only_dev_app/features/profile/widgets/profile_menu_group.dart';
import 'package:only_dev_app/features/profile/widgets/profile_menu_item.dart';
import 'package:only_dev_app/theme/app_palette.dart';
import 'package:only_dev_app/features/profile/widgets/profile_stats_card.dart';
import 'package:only_dev_app/features/settings/provider/language_provider.dart';
import 'package:only_dev_app/features/settings/provider/theme_provider.dart';
import 'package:only_dev_app/generated/l10n.dart';
import 'package:only_dev_app/model/user_model.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/utils/auth_guard_utils.dart';
import 'package:only_dev_app/utils/compress_image_util.dart';
import 'package:only_dev_app/utils/image_picker_utils.dart';
import 'package:only_dev_app/utils/show_dialog_sign_out_utils.dart';

class UserInformationScreen extends ConsumerStatefulWidget {
  const UserInformationScreen({super.key});

  @override
  ConsumerState<UserInformationScreen> createState() =>
      _UserInformationScreenState();
}

class _UserInformationScreenState extends ConsumerState<UserInformationScreen> {
  final ScrollController _scrollController = ScrollController();

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _onRefresh() async {
    try {
      await ref.read(userProfileProvider.notifier).loadProfile();
      if (mounted) {
        final regProvider = ref.read(registrationNotifierProvider);
        await regProvider.init();
      }
    } catch (_) {}
  }

  Future<void> _pickImage() async {
    try {
      final File? croppedFile = await ImageUtils.pickImage();
      if (croppedFile != null) {
        final File? compressedImage =
            await CompressImageUtils.compressImage(croppedFile);
        if (compressedImage != null) {
          EasyLoading.show(status: 'Updating profile avatar...');
          await ref
              .read(userProfileProvider.notifier)
              .uploadAvatar(compressedImage);

          if (!mounted) return;
          final updatedUser = ref.read(userProfileProvider).user;
          if (updatedUser != null) {
            ref.read(userNotifierProvider).setUserData(updatedUser);
          }
          EasyLoading.showSuccess('Avatar updated successfully!');
        }
      }
    } catch (e) {
      EasyLoading.dismiss();
      if (kDebugMode) {
        print('Error uploading avatar: $e');
      }
      EasyLoading.showError('Failed to upload avatar');
    }
  }

  Future<void> _handleLogout() async {
    final localization = AppLocalizations.of(context);
    final bool? confirm = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (context) => LogOutDialog(
        title: localization.logout_title,
        message: localization.logout_message,
        icon: Icons.logout_rounded,
      ),
    );

    if (confirm == true && mounted) {
      EasyLoading.show(status: 'Signing out...');
      try {
        final userProvider = ref.read(userNotifierProvider);
        await userProvider.handleUserLogout();
      } finally {
        EasyLoading.dismiss();
      }
    }
  }

  void _showAboutDialog(BuildContext context, bool isDark) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      backgroundColor: AppPalette.of(context).card,
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: isDark ? Colors.white24 : Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(height: 20),
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.12),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.code_rounded,
                    size: 32,
                    color: Theme.of(context).colorScheme.primary,
                  ),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Only Dev',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Version 1.0.0 (Build 2026)',
                  style: TextStyle(
                    fontSize: 13,
                    color: isDark ? Colors.white54 : Colors.grey.shade600,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'The developer-centric learning platform built for modern full-stack development, streaming video tutorials, and interactive coding quizzes.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.4,
                    color: isDark ? Colors.white70 : Colors.black87,
                  ),
                ),
                const SizedBox(height: 24),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => Navigator.pop(context),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: const Text('Close'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localization = AppLocalizations.of(context);

    final profileState = ref.watch(userProfileProvider);
    final userProviderState = ref.watch(userNotifierProvider);
    final regProvider = ref.watch(registrationNotifierProvider);
    final themeProvider = ref.watch(themeNotifierProvider);
    final languageProvider = ref.watch(languageNotifierProvider);

    final currentUser = profileState.user ?? userProviderState.user;

    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
        title: Text(
          'Profile',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: AppPalette.of(context).textPrimary,
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Toggle Theme',
            icon: Icon(
              themeProvider.currentTheme == ThemeMode.dark
                  ? Icons.light_mode_rounded
                  : Icons.dark_mode_rounded,
              color: AppPalette.of(context).icon,
              size: 22,
            ),
            onPressed: () {
              themeProvider.switchTheme();
            },
          ),
          IconButton(
            tooltip: localization.editProfile,
            icon: Icon(
              CupertinoIcons.pencil,
              size: 20,
              color: AppPalette.of(context).icon,
            ),
            onPressed: () async {
              if (currentUser != null) {
                userProviderState.setUserData(currentUser);
                context.push(RoutesPath.editProfileInformation);
              } else {
                final loggedIn = await AuthGuard.requireAuth(
                  context,
                  title: 'Sign In to Edit Profile',
                  message: 'Please sign in to update your profile details and preferences.',
                );
                if (loggedIn && context.mounted) {
                  context.push(RoutesPath.editProfileInformation);
                }
              }
            },
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _onRefresh,
        child: profileState.isLoading && currentUser == null && AuthGuard.isAuthenticated()
            ? const Center(
                child: CircularProgressIndicator(),
              )
            : currentUser == null
                ? (!AuthGuard.isAuthenticated()
                    ? _buildGuestContent(
                        context,
                        isDark: isDark,
                        localization: localization,
                        themeProvider: themeProvider,
                        languageProvider: languageProvider,
                      )
                    : _buildEmptyState(isDark))
                : _buildProfileContent(
                    context,
                    user: currentUser,
                    isDark: isDark,
                    localization: localization,
                    enrolledCoursesCount: regProvider.registeredCourses.length,
                    themeProvider: themeProvider,
                    languageProvider: languageProvider,
                  ),
      ),
    );
  }

  Widget _buildEmptyState(bool isDark) {
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: SizedBox(
        height: MediaQuery.of(context).size.height * 0.7,
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.person_off_rounded,
                size: 64,
                color: isDark ? Colors.white38 : Colors.grey.shade400,
              ),
              const SizedBox(height: 16),
              const Text(
                'Could not load profile information',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 12),
              ElevatedButton.icon(
                onPressed: _onRefresh,
                icon: const Icon(Icons.refresh_rounded, size: 18),
                label: const Text('Try Again'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildGuestContent(
    BuildContext context, {
    required bool isDark,
    required AppLocalizations localization,
    required CustomizeThemeProvider themeProvider,
    required LanguageProvider languageProvider,
  }) {
    final palette = AppPalette.of(context);
    return ListView(
      controller: _scrollController,
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      children: [
        // Guest Welcome Card
        Container(
          padding: const EdgeInsets.all(24),
          decoration: palette.cardDecoration(radius: 20),
          child: Column(
            children: [
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: palette.accentSoft,
                ),
                child: Icon(
                  Icons.person_outline_rounded,
                  size: 40,
                  color: palette.accent,
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Welcome to Only Dev',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: palette.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Sign in to access your enrolled courses, track your learning progress, and customize your profile.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 13,
                  height: 1.4,
                  color: palette.textSecondary,
                ),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                height: 48,
                child: ElevatedButton.icon(
                  onPressed: () => context.push(RoutesPath.login),
                  icon: const Icon(Icons.login_rounded, size: 20),
                  label: const Text(
                    'Sign In / Register',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: palette.accent,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        // Protected Account Actions
        ProfileMenuGroup(
          title: localization.yourAccount,
          items: [
            ProfileMenuItem(
              icon: CupertinoIcons.person,
              title: localization.editProfile,
              subtitle: 'Update your name, headline and bio',
              onTap: () async {
                final loggedIn = await AuthGuard.requireAuth(
                  context,
                  title: 'Sign In to Edit Profile',
                  message: 'Please sign in to update your profile details and preferences.',
                );
                if (loggedIn && context.mounted) {
                  context.push(RoutesPath.editProfileInformation);
                }
              },
            ),
            ProfileMenuItem(
              icon: Icons.video_library_outlined,
              title: localization.myCourses,
              subtitle: 'Access your enrolled courses and progress',
              onTap: () async {
                final loggedIn = await AuthGuard.requireAuth(
                  context,
                  title: 'Sign In for My Courses',
                  message: 'Please sign in to see your enrolled courses and learning progress.',
                );
                if (loggedIn && context.mounted) {
                  context.push(RoutesPath.myCoursesScreen);
                }
              },
            ),
            ProfileMenuItem(
              icon: Icons.workspace_premium_outlined,
              title: 'My Certificates',
              subtitle: 'View and copy your earned course certificates',
              onTap: () async {
                final loggedIn = await AuthGuard.requireAuth(
                  context,
                  title: 'Sign In for My Certificates',
                  message: 'Please sign in to view your earned course certificates.',
                );
                if (loggedIn && context.mounted) {
                  context.push(RoutesPath.myCertificatesScreen);
                }
              },
            ),
            ProfileMenuItem(
              icon: Icons.favorite_border_rounded,
              title: 'Saved Courses',
              subtitle: 'View your bookmarked courses and wishlist',
              onTap: () async {
                final loggedIn = await AuthGuard.requireAuth(
                  context,
                  title: 'Sign In for Saved Courses',
                  message: 'Please sign in to view your saved courses.',
                );
                if (loggedIn && context.mounted) {
                  context.push(RoutesPath.savedCoursesScreen);
                }
              },
            ),
            ProfileMenuItem(
              icon: Icons.quiz_outlined,
              title: 'My Quiz Attempts',
              subtitle: 'Review your quiz scores and pass history',
              onTap: () async {
                final loggedIn = await AuthGuard.requireAuth(
                  context,
                  title: 'Sign In for Quiz Attempts',
                  message: 'Please sign in to view your quiz attempts.',
                );
                if (loggedIn && context.mounted) {
                  context.push(RoutesPath.myQuizAttemptsScreen);
                }
              },
            ),
          ],
        ),
        const SizedBox(height: 16),
        // App Preferences
        ProfileMenuGroup(
          title: localization.appSettings,
          items: [
            ProfileMenuItem(
              icon: isDark
                  ? Icons.dark_mode_rounded
                  : Icons.light_mode_rounded,
              title: 'Dark Mode',
              subtitle: isDark ? 'Dark theme enabled' : 'Light theme enabled',
              trailing: Switch.adaptive(
                value: isDark,
                activeTrackColor: AppPalette.of(context).accent,
                onChanged: (value) {
                  themeProvider.switchTheme();
                },
              ),
              onTap: () {
                themeProvider.switchTheme();
              },
            ),
            ProfileMenuItem(
              icon: Icons.translate_rounded,
              title: localization.chooseLanguage,
              subtitle: 'Selected: ${languageProvider.locale.languageCode == 'km' ? localization.khmer : localization.english}',
              trailing: ProfileBadgeTrailing(
                badge: languageProvider.locale.languageCode.toUpperCase(),
              ),
              onTap: () =>
                  context.pushNamed(RoutesPath.languageSelectionScreen),
            ),
          ],
        ),
        const SizedBox(height: 16),
        // Support & Legal
        ProfileMenuGroup(
          title: 'Support & Legal',
          items: [
            ProfileMenuItem(
              icon: Icons.info_outline_rounded,
              title: 'About Only Dev',
              subtitle: 'Version 1.0.0 (Build 2026)',
              onTap: () => _showAboutDialog(context, isDark),
            ),
          ],
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  Widget _buildProfileContent(
    BuildContext context, {
    required UserModel user,
    required bool isDark,
    required AppLocalizations localization,
    required int enrolledCoursesCount,
    required CustomizeThemeProvider themeProvider,
    required LanguageProvider languageProvider,
  }) {
    final languageName = languageProvider.locale.languageCode == 'km'
        ? localization.khmer
        : localization.english;

    return ListView(
      controller: _scrollController,
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      children: [
        // 1. Hero Header Card
        ProfileHeaderCard(
          user: user,
          onCameraTap: _pickImage,
        ),
        const SizedBox(height: 12),

        // 2. Stats Overview Card
        ProfileStatsCard(
          user: user,
          enrolledCoursesCount: enrolledCoursesCount,
        ),
        const SizedBox(height: 12),

        const LearningStreakCard(),
        const SizedBox(height: 16),

        // 3. Learning & Account Section
        ProfileMenuGroup(
          title: localization.yourAccount,
          items: [
            ProfileMenuItem(
              icon: CupertinoIcons.person,
              title: localization.editProfile,
              subtitle: 'Update your name, headline and bio',
              onTap: () {
                ref.read(userNotifierProvider).setUserData(user);
                context.push(RoutesPath.editProfileInformation);
              },
            ),
            ProfileMenuItem(
              icon: Icons.video_library_outlined,
              title: localization.myCourses,
              subtitle: 'Access your enrolled courses and progress',
              trailing: ProfileBadgeTrailing(
                badge: enrolledCoursesCount > 0
                    ? '$enrolledCoursesCount active'
                    : null,
              ),
              onTap: () => context.push(RoutesPath.myCoursesScreen),
            ),
            ProfileMenuItem(
              icon: Icons.workspace_premium_outlined,
              title: 'My Certificates',
              subtitle: 'View and copy your earned course certificates',
              onTap: () => context.push(RoutesPath.myCertificatesScreen),
            ),
            ProfileMenuItem(
              icon: Icons.favorite_border_rounded,
              title: 'Saved Courses',
              subtitle: 'View your bookmarked courses and wishlist',
              onTap: () => context.push(RoutesPath.savedCoursesScreen),
            ),
            ProfileMenuItem(
              icon: Icons.quiz_outlined,
              title: 'My Quiz Attempts',
              subtitle: 'Review your quiz scores and pass history',
              onTap: () => context.push(RoutesPath.myQuizAttemptsScreen),
            ),
            ProfileMenuItem(
              icon: Icons.layers_outlined,
              title: 'Learning Paths',
              subtitle: 'Explore curated course bundles and save',
              onTap: () => context.push(RoutesPath.bundlesScreen),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // 4. Preferences Section
        ProfileMenuGroup(
          title: localization.appSettings,
          items: [
            ProfileMenuItem(
              icon: isDark
                  ? Icons.dark_mode_rounded
                  : Icons.light_mode_rounded,
              title: 'Dark Mode',
              subtitle: isDark ? 'Dark theme enabled' : 'Light theme enabled',
              trailing: Switch.adaptive(
                value: isDark,
                activeTrackColor: AppPalette.of(context).accent,
                onChanged: (value) {
                  themeProvider.switchTheme();
                },
              ),
              onTap: () {
                themeProvider.switchTheme();
              },
            ),
            ProfileMenuItem(
              icon: Icons.translate_rounded,
              title: localization.chooseLanguage,
              subtitle: 'Selected: $languageName',
              trailing: ProfileBadgeTrailing(
                badge: languageProvider.locale.languageCode.toUpperCase(),
              ),
              onTap: () =>
                  context.pushNamed(RoutesPath.languageSelectionScreen),
            ),
            ProfileMenuItem(
              icon: Icons.notifications_none_rounded,
              title: localization.notifications,
              subtitle: 'Notification permissions and alerts',
              onTap: () => context.push(RoutesPath.isEnableNotifications),
            ),
            ProfileMenuItem(
              icon: Icons.settings_outlined,
              title: localization.settings,
              subtitle: 'General application settings',
              onTap: () => context.push(RoutesPath.settingscreen),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // 5. Support & Legal Section
        ProfileMenuGroup(
          title: 'Support & Legal',
          items: [
            ProfileMenuItem(
              icon: Icons.notifications_active_outlined,
              title: 'Notification Preferences',
              subtitle: 'Manage announcements, Q&A, and promo alerts',
              onTap: () =>
                  context.push(RoutesPath.notificationPreferencesScreen),
            ),
            ProfileMenuItem(
              icon: Icons.info_outline_rounded,
              title: 'About Only Dev',
              subtitle: 'Version 1.0.0 (Build 2026)',
              onTap: () => _showAboutDialog(context, isDark),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // 6. Logout Section
        ProfileMenuGroup(
          items: [
            ProfileMenuItem(
              icon: Icons.logout_rounded,
              title: localization.logOut,
              subtitle: 'Sign out from this device',
              isDestructive: true,
              onTap: _handleLogout,
            ),
          ],
        ),
        const SizedBox(height: 32),
      ],
    );
  }
}
