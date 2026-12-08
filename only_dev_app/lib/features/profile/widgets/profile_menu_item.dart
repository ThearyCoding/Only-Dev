import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/theme/app_palette.dart';
import 'package:only_dev_app/widgets/app_widgets/app_zoom_tap.dart';

class ProfileMenuItem extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool isDestructive;

  const ProfileMenuItem({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    this.trailing,
    this.onTap,
    this.isDestructive = false,
  });

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final titleColor = isDestructive ? palette.danger : palette.textPrimary;
    final iconColor = isDestructive ? palette.danger : palette.icon;
    final iconTile = isDestructive ? palette.dangerSoft : palette.iconTile;

    return AppZoomTap(
      beginDuration: const Duration(milliseconds: 20),
      endDuration: const Duration(milliseconds: 100),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        color: Colors.transparent,
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: iconTile,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: iconColor, size: 20),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: titleColor,
                    ),
                  ),
                  if (subtitle != null && subtitle!.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(
                      subtitle!,
                      style: TextStyle(
                        fontSize: 12,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            if (trailing != null)
              trailing!
            else if (onTap != null && !isDestructive)
              ProfileChevron(color: palette.textMuted),
          ],
        ),
      ),
    );
  }
}

/// The "go to" arrow at the end of a menu row.
class ProfileChevron extends StatelessWidget {
  final Color color;

  const ProfileChevron({super.key, required this.color});

  @override
  Widget build(BuildContext context) {
    return Icon(Icons.arrow_forward_ios_rounded, size: 14, color: color);
  }
}

/// Small rounded label in the brand color, e.g. "3 active" or "EN".
class ProfileBadge extends StatelessWidget {
  final String label;

  const ProfileBadge({super.key, required this.label});

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: palette.accentSoft,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.bold,
          color: palette.accent,
        ),
      ),
    );
  }
}

/// Badge followed by the chevron, for rows that show a value.
class ProfileBadgeTrailing extends StatelessWidget {
  final String? badge;

  const ProfileBadgeTrailing({super.key, this.badge});

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (badge != null && badge!.isNotEmpty) ...[
          ProfileBadge(label: badge!),
          const SizedBox(width: 8),
        ],
        ProfileChevron(color: palette.textMuted),
      ],
    );
  }
}
