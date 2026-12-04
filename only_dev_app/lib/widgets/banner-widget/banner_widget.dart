import 'package:carousel_slider/carousel_slider.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/model/banner_model.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:shimmer/shimmer.dart';
import 'package:url_launcher/url_launcher.dart';
import '../app_widgets/app_image_widget.dart';

class BannerWidget extends ConsumerWidget {
  const BannerWidget({super.key});

  Future<void> _handleBannerTap(BuildContext context, BannerModel banner) async {
    switch (banner.actionType) {
      case 'course':
        if (banner.targetId.isNotEmpty) {
          context.push(
            RoutesPath.detailCourseScreen,
            extra: {
              'categoryId': '',
              'courseId': banner.targetId,
            },
          );
        }
        break;
      case 'category':
        if (banner.targetId.isNotEmpty) {
          context.push(
            RoutesPath.courseScreen,
            extra: {
              'cateogoryId': banner.targetId,
              'title': banner.title.isNotEmpty ? banner.title : 'Courses',
            },
          );
        }
        break;
      case 'webview':
        final uri = Uri.tryParse(banner.targetUrl);
        if (uri != null) {
          await launchUrl(uri, mode: LaunchMode.inAppBrowserView);
        }
        break;
      case 'route':
        if (banner.targetUrl.isNotEmpty) {
          context.push(banner.targetUrl);
        }
        break;
      case 'detail':
        context.push(RoutesPath.bannerDetailScreen, extra: banner);
        break;
      default:
        break;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bannerController = ref.watch(bannersNotifierProvider);
    if (bannerController.isLoading) {
      return Shimmer.fromColors(
        baseColor: Colors.grey[300]!,
        highlightColor: Colors.grey[100]!,
        child: Container(
          width: double.infinity,
          height: 90.0,
          color: Colors.white,
        ),
      );
    } else if (bannerController.banners.isEmpty) {
      return LayoutBuilder(builder: (context, constraints) {
        double height;
        if (constraints.maxWidth < 360) {
          // Small mobile devices
          height = 90.0;
        } else if (constraints.maxWidth < 480) {
          // Medium mobile devices
          height = 100.0;
        } else if (constraints.maxWidth < 600) {
          // Large mobile devices
          height = 110.0;
        } else {
          // Tablets
          height = 140.0;
        }
        return Container(
            width: constraints.maxWidth,
            height: height,
            margin: const EdgeInsets.symmetric(horizontal: 2.0),
            child: const Center(child: Text("No Banners Found!")));
      });
    } else {
      return LayoutBuilder(
        builder: (context, constraints) {
          double height;
          if (constraints.maxWidth < 360) {
            // Small mobile devices
            height = 90.0;
          } else if (constraints.maxWidth < 480) {
            // Medium mobile devices
            height = 100.0;
          } else if (constraints.maxWidth < 600) {
            // Large mobile devices
            height = 110.0;
          } else {
            // Tablets
            height = 140.0;
          }

          return CarouselSlider(
            options: CarouselOptions(
              viewportFraction: 1,
              height: height,
              autoPlay: true,
              enlargeCenterPage: true,
              padEnds: false,
            ),
            items: bannerController.banners.map((banner) {
              return Builder(
                builder: (BuildContext context) {
                  return GestureDetector(
                    onTap: () => _handleBannerTap(context, banner),
                    child: Container(
                      width: constraints.maxWidth,
                      margin: const EdgeInsets.symmetric(horizontal: 2.0),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: AppImageWidget(
                        imageUrl: banner.imageUrl,
                        width: constraints.maxWidth,
                        height: height,
                        fit: BoxFit.cover,
                        borderRadius: BorderRadius.circular(10),
                        fallbackIcon: Icons.campaign_outlined,
                      ),
                    ),
                  );
                },
              );
            }).toList(),
          );
        },
      );
    }
  }
}
