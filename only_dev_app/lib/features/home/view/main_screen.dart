import 'package:cupertino_ui/cupertino_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/core/app_style.dart';
import 'package:only_dev_app/core/providers/app_providers.dart';
import 'package:only_dev_app/features/courses/view/course_list_screen.dart';
import 'package:only_dev_app/features/feed/provider/feed_provider.dart';
import 'package:only_dev_app/features/feed/view/feed_screen.dart';
import 'package:only_dev_app/features/notifications/view/notification_screen.dart';
import 'package:only_dev_app/features/profile/view/user_information_screen.dart';
import 'package:only_dev_app/features/search/view/search_page.dart';
import 'package:only_dev_app/widgets/navigation/liquid_glass_nav_bar.dart';
import 'home_screen.dart';

class MainPage extends ConsumerWidget {
  const MainPage({super.key});

  static const int feedIndex = 2;
  static const int notificationsIndex = 3;
  static const int profileIndex = 4;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedIndex = ref.watch(bottomNavIndexProvider);
    final unreadCount =
        ref.watch(notificationNotifierProvider).unreadCount.value;
    final isFeed = selectedIndex == feedIndex;
    // Keep the feed provider alive for the whole session of MainPage.
    ref.watch(feedNotifierProvider.select((s) => s.hasLoaded));

    return Scaffold(
      // Let page content scroll behind the floating glass bar.
      extendBody: true,
      body: IndexedStack(
        index: selectedIndex,
        children: const [
          HomePage(),
          CourseListScreen(),
          FeedScreen(),
          NotificationsScreen(),
          UserInformationScreen(),
        ],
      ),
      // The feed is a dark full-screen video page, so give the bar a dark
      // look there regardless of the app theme.
      bottomNavigationBar: Theme(
        data: isFeed
            ? Theme.of(context).copyWith(
                colorScheme: Theme.of(context)
                    .colorScheme
                    .copyWith(brightness: Brightness.dark),
              )
            : Theme.of(context),
        child: LiquidGlassNavBar(
          currentIndex: selectedIndex,
          activeColor: AppStyle.primaryColor,
          items: [
            const LiquidGlassNavItem(
              label: 'Home',
              icon: CupertinoIcons.house,
              activeIcon: CupertinoIcons.house_fill,
            ),
            const LiquidGlassNavItem(
              label: 'Courses',
              icon: CupertinoIcons.play_rectangle,
              activeIcon: CupertinoIcons.play_rectangle_fill,
            ),
            const LiquidGlassNavItem(
              label: 'Feed',
              icon: CupertinoIcons.play_circle,
              activeIcon: CupertinoIcons.play_circle_fill,
            ),
            LiquidGlassNavItem(
              label: 'Alerts',
              icon: CupertinoIcons.bell,
              activeIcon: CupertinoIcons.bell_fill,
              badgeCount: unreadCount,
            ),
            const LiquidGlassNavItem(
              label: 'Profile',
              icon: CupertinoIcons.person,
              activeIcon: CupertinoIcons.person_fill,
            ),
          ],
          onTap: (index) {
            ref.read(bottomNavIndexProvider.notifier).state = index;
            ref
                .read(feedNotifierProvider.notifier)
                .setVisible(index == feedIndex);
            if (index == notificationsIndex) {
              ref.read(notificationNotifierProvider).markAllAsRead();
            }
          },
          trailingIcon: CupertinoIcons.search,
          trailingTooltip: 'Search',
          onTrailingTap: () {
            ref.read(feedNotifierProvider.notifier).pause();
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const SearchPage()),
            );
          },
        ),
      ),
    );
  }
}
