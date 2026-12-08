import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/theme/app_palette.dart';
import 'package:only_dev_app/model/user_model.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/widgets/app_widgets/app_zoom_tap.dart';

class ProfileStatsCard extends StatelessWidget {
  final UserModel user;
  final int enrolledCoursesCount;

  const ProfileStatsCard({
    super.key,
    required this.user,
    required this.enrolledCoursesCount,
  });

  String _formatJoinDate(String? rawDate) {
    if (rawDate == null || rawDate.isEmpty) return '2026';
    try {
      final parsed = DateTime.tryParse(rawDate);
      if (parsed != null) {
        return '${parsed.year}';
      }
    } catch (_) {}
    return '2026';
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
      decoration: palette.cardDecoration(),
      child: Row(
        children: [
          Expanded(
            child: AppZoomTap(
              onTap: () => context.push(RoutesPath.myCoursesScreen),
              child: _buildStatItem(
                context,
                icon: Icons.school_rounded,
                value: '$enrolledCoursesCount',
                label: 'Courses',
                palette: palette,
              ),
            ),
          ),
          _buildVerticalDivider(palette),
          Expanded(
            child: _buildStatItem(
              context,
              icon: Icons.workspace_premium_rounded,
              value: user.role.isNotEmpty ? user.role : 'Student',
              label: 'Role',
              palette: palette,
            ),
          ),
          _buildVerticalDivider(palette),
          Expanded(
            child: _buildStatItem(
              context,
              icon: Icons.event_available_rounded,
              value: _formatJoinDate(user.createdAt),
              label: 'Joined',
              palette: palette,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVerticalDivider(AppPalette palette) {
    return Container(height: 36, width: 1, color: palette.border);
  }

  Widget _buildStatItem(
    BuildContext context, {
    required IconData icon,
    required String value,
    required String label,
    required AppPalette palette,
  }) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 16, color: palette.accent),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                value,
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: palette.textPrimary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w500,
            color: palette.textSecondary,
          ),
        ),
      ],
    );
  }
}

