import 'dart:developer';
import 'dart:io';
import 'package:image_picker/image_picker.dart';

class ImageUtils {
  static bool _isFilePickerActive = false;
  static final ImagePicker _picker = ImagePicker();

  /// Picks an image for an avatar, resized and JPEG-compressed by the picker
  /// itself (max 1024 px, quality 70). Avatars are shown in a circle with
  /// `BoxFit.cover`, so no separate crop step is needed.
  static Future<File?> pickImage(
      {ImageSource source = ImageSource.gallery}) async {
    if (_isFilePickerActive) {
      return null;
    }
    _isFilePickerActive = true;

    try {
      final XFile? pickedFile = await _picker.pickImage(
        source: source,
        maxWidth: 1024,
        maxHeight: 1024,
        imageQuality: 70,
      );
      if (pickedFile != null) return File(pickedFile.path);
    } catch (e) {
      log('Error picking image: $e');
    } finally {
      _isFilePickerActive = false;
    }
    return null;
  }
}
