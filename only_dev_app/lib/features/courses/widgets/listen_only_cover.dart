import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';

/// Drawn by the lesson player between the video and its controls
/// (`PlayerConfiguration.overlay`). In "Listen only" mode it hides the video
/// behind the course cover; the player controls stay usable on top of it.
class ListenOnlyCover extends ConsumerWidget {
  final CourseContentParams params;

  const ListenOnlyCover({super.key, required this.params});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isListenOnly = ref.watch(
      courseContentNotifierProvider(params).select((s) => s.isListenOnly),
    );
    if (!isListenOnly) {
      return const Positioned.fill(child: SizedBox.shrink());
    }

    final lectureTitle = ref.watch(
      courseContentNotifierProvider(params)
          .select((s) => s.currentLecture?.title ?? ''),
    );
    final coverImageUrl = ref.watch(
      courseContentNotifierProvider(params).select((s) => s.courseImageUrl),
    );

    return Positioned.fill(
      child: IgnorePointer(
        child: Stack(
          fit: StackFit.expand,
          children: [
            const ColoredBox(color: Colors.black),
            if (coverImageUrl.isNotEmpty)
              Opacity(
                opacity: 0.35,
                child: AppImageWidget(
                  imageUrl: coverImageUrl,
                  fit: BoxFit.cover,
                  backgroundColor: Colors.black,
                ),
              ),
            Center(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.headphones_rounded,
                      color: Colors.white,
                      size: 40,
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Listening to audio',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    if (lectureTitle.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(
                        lectureTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
