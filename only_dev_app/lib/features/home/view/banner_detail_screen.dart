import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/model/banner_model.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';
import 'package:url_launcher/url_launcher.dart';

class BannerDetailScreen extends StatelessWidget {
  final BannerModel banner;

  const BannerDetailScreen({super.key, required this.banner});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Text(banner.title.isNotEmpty ? banner.title : 'Announcement'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: AppImageWidget(
                imageUrl: banner.imageUrl,
                width: double.infinity,
                height: 200,
                fit: BoxFit.cover,
                fallbackIcon: Icons.campaign_outlined,
              ),
            ),
            const SizedBox(height: 20),
            if (banner.title.isNotEmpty) ...[
              Text(
                banner.title,
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: isDark ? Colors.white : Colors.black87,
                ),
              ),
              const SizedBox(height: 12),
            ],
            if (banner.description.isNotEmpty)
              Text(
                banner.description,
                style: TextStyle(
                  fontSize: 15,
                  height: 1.5,
                  color: isDark ? Colors.white70 : Colors.black54,
                ),
              ),
            if (banner.targetUrl.isNotEmpty) ...[
              const SizedBox(height: 24),
              ElevatedButton.icon(
                onPressed: () async {
                  final uri = Uri.tryParse(banner.targetUrl);
                  if (uri != null) {
                    await launchUrl(uri, mode: LaunchMode.inAppBrowserView);
                  }
                },
                icon: const Icon(Icons.open_in_new),
                label: const Text('Learn More'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
