import 'dart:developer';
import '../../di/dependency_injection.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/services.dart';
import 'package:only_dev_app/widgets/loadings_widget/app_loading.dart';
import 'package:google_sign_in/google_sign_in.dart';

import '../../utils/app_toast_utils.dart';

class AuthServiceGoogle {
  final FirebaseAuth _auth = inject(firebaseAuthProvider);
  final GoogleSignIn _googleSignIn = GoogleSignIn();
  Future<User?> signInWithGoogle() async {
    try {
      AppLoading.show();
      await _googleSignIn.signOut();

      final GoogleSignInAccount? googleSignInAccount =
          await _googleSignIn.signIn();
      if (googleSignInAccount == null) {
        log('User canceled sign-in.');
        AppLoading.dismiss();
        return null;
      }

      final GoogleSignInAuthentication googleAuth =
          await googleSignInAccount.authentication;

      final AuthCredential credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );

      final UserCredential authResult =
          await _auth.signInWithCredential(credential);

      return authResult.user;
    } on PlatformException catch (error) {
      AppLoading.dismiss();
      log("PlatformException occurred: ${error.message}");
      AppToastUtils.error('A network error occurred. Please try again.');
    } on FirebaseAuthException catch (error) {
      AppLoading.dismiss();
      AppToastUtils.showFirebaseError(error);
    } finally {
      AppLoading.dismiss();
    }
    return null;
  }

  bool isSignedInWithGoogle(User user) {
    for (var userInfo in user.providerData) {
      if (userInfo.providerId == 'google.com') {
        return true;
      }
    }
    return false;
  }
}
