import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';
import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:only_dev_app/widgets/loadings_widget/app_loading.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';

class DetailImageScreen extends ConsumerWidget {
  final String imageUrl;

  const DetailImageScreen({super.key, required this.imageUrl});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final provider = AppImageWidget.safeNetworkImageProvider(imageUrl);

    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          provider != null
              ? InteractiveViewer(
                  minScale: 1,
                  maxScale: 4,
                  child: SizedBox.expand(
                    child: Image(image: provider, fit: BoxFit.contain),
                  ),
                )
              : const Center(
                  child: Icon(
                    Icons.image_not_supported_outlined,
                    color: Colors.white54,
                    size: 64,
                  ),
                ),
          Positioned(
            top: 40,
            left: 16,
            child: GestureDetector(
              onTap: () {
                context.pop();
              },
              child: Container(
                height: 40,
                width: 40,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.black.withValues(alpha: 0.5),
                ),
                child: const Icon(
                  Icons.arrow_back_ios,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ),
          ),
          Positioned(
            top: 40,
            right: 16,
            child: GestureDetector(
              onTap: () async {
                AppLoading.show(
                    status: 'Please wait there are deletings in progress');
                await ref
                    .read(userProfileProvider.notifier)
                    .updateProfile(avatarUrl: '');
                AppLoading.dismiss();
                if (!context.mounted) return;
                context.pop();
              },
              child: Container(
                height: 40,
                width: 40,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.black.withValues(alpha: 0.5),
                ),
                child: const Icon(
                  CupertinoIcons.delete,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
