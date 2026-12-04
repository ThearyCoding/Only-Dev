import 'package:material_ui/material_ui.dart';
import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/features/auth/view/login_with_social_media_or_sign_up_with_email.dart';
import '../../routes/app_routes.dart';
import 'package:only_dev_app/data/repositories/user_repository.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/home/view/main_screen.dart';
import 'package:only_dev_app/service/api/dio_client.dart';

class AuthStateHandler extends ConsumerWidget {
  const AuthStateHandler({super.key});

  Future<bool> _checkInfoComplete(User currentUser) async {
    try {
      final profile = await locator<UserRepository>().getMyProfile();
      return profile.fullName.trim().isNotEmpty && profile.fullName != 'Unknown';
    } catch (_) {
      return (currentUser.displayName?.isNotEmpty ?? false);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authProvider = ref.watch(authNotifierProvider);
    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return Center(child: Text(snapshot.error.toString()));
        } else if (snapshot.connectionState == ConnectionState.active) {
          User? currentUser = snapshot.data;

          if (currentUser != null) {
            bool isLoggedIn = authProvider.isLoggedIn;

            if (isLoggedIn) {
              return const MainPage();
            } else {
              return FutureBuilder<bool>(
                future: _checkInfoComplete(currentUser),
                builder: (context, infoSnapshot) {
                  if (infoSnapshot.connectionState == ConnectionState.waiting) {
                    return const Center(
                      child: CupertinoActivityIndicator(),
                    );
                  } else {
                    if (infoSnapshot.data == true) {
                      authProvider.saveUserLoginStatus(true);
                      return const MainPage();
                    } else {
                      WidgetsBinding.instance.addPostFrameCallback((_) {
                        context.push(
                          RoutesPath.completeInfo,
                          extra: currentUser,
                        );
                      });

                      return const SizedBox.shrink();
                    }
                  }
                },
              );
            }
          } else {
            final token = locator<DioClient>().authInterceptor.token;
            if (authProvider.isLoggedIn && token != null && token.isNotEmpty) {
              return const MainPage();
            }
            return const LoginwithSocialMediaOrSignUpWithEmail();
          }
        } else if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(
            child: CircularProgressIndicator.adaptive(),
          );
        }
        final token = locator<DioClient>().authInterceptor.token;
        if (authProvider.isLoggedIn && token != null && token.isNotEmpty) {
          return const MainPage();
        }
        return const LoginwithSocialMediaOrSignUpWithEmail();
      },
    );
  }
}
