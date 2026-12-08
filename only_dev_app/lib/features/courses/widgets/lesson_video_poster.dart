import 'package:cupertino_ui/cupertino_ui.dart' show CupertinoActivityIndicator;
import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';

/// Shown by the lesson player under the video until the first frame is
/// ready (`PlayerDataSource.placeholder`), so a loading lesson shows its
/// image and a spinner instead of a black box.
class LessonVideoPoster extends StatelessWidget {
  final String imageUrl;

  const LessonVideoPoster({super.key, required this.imageUrl});

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        const ColoredBox(color: Colors.black),
        if (imageUrl.isNotEmpty)
          AppImageWidget(
            imageUrl: imageUrl,
            fit: BoxFit.cover,
            backgroundColor: Colors.black,
            placeholder: (_, __) => const SizedBox.shrink(),
            errorWidget: (_, __, ___) => const SizedBox.shrink(),
          ),
        const ColoredBox(color: Color(0x66000000)),
        const Center(
          child: CupertinoActivityIndicator(color: Colors.white, radius: 14),
        ),
      ],
    );
  }
}
