import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:only_dev_app/theme/app_palette.dart';
import 'package:only_dev_app/model/user_model.dart';
import 'package:only_dev_app/routes/app_routes.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';
import 'package:zoom_tap_animation/zoom_tap_animation.dart';

class ProfileHeaderCard extends StatelessWidget {
  final UserModel user;
  final VoidCallback onCameraTap;

  const ProfileHeaderCard({
    super.key,
    required this.user,
    required this.onCameraTap,
  });

  Color _resolveUserColor(String? rawColor, Color fallback) {
    if (rawColor != null && rawColor.trim().isNotEmpty) {
      final sanitized = rawColor.trim();
      final hex = sanitized.startsWith('#')
          ? '0xff${sanitized.substring(1)}'
          : (rawColor.startsWith('0x') ? rawColor : '0xff$sanitized');
      final parsed = int.tryParse(hex);
      if (parsed != null) {
        return Color(parsed);
      }
    }
    return fallback;
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final primaryColor = palette.accent;

    final avatarUrl = user.photoURL.isNotEmpty
        ? user.photoURL
        : (user.avatarUrl != null && user.avatarUrl!.isNotEmpty)
            ? user.avatarUrl!
            : null;

    final userBgColor = _resolveUserColor(user.backgroundColor, primaryColor);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      decoration: palette.cardDecoration(radius: 20),
      child: Column(
        children: [
          // Avatar Stack
          Stack(
            alignment: Alignment.bottomRight,
            children: [
              Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: palette.accentSoft, width: 3),
                ),
                child: GestureDetector(
                  onTap: (avatarUrl != null && avatarUrl.isNotEmpty)
                      ? () => context.push(
                            RoutesPath.detailImageScreen,
                            extra: {'imageUrl': avatarUrl},
                          )
                      : null,
                  child: AppCircleAvatar(
                    imageUrl: avatarUrl,
                    name: user.fullName,
                    radius: 46,
                    backgroundColor: userBgColor,
                    textStyle: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 32,
                    ),
                  ),
                ),
              ),
              Positioned(
                bottom: 2,
                right: 2,
                child: ZoomTapAnimation(
                  onTap: onCameraTap,
                  child: Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      color: primaryColor,
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: palette.card,
                        width: 2.5,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.2),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.camera_alt_rounded,
                      color: Colors.white,
                      size: 16,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // User Full Name & Role Badge
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Flexible(
                child: Text(
                  user.fullName.isNotEmpty
                      ? user.fullName
                      : '${user.firstName} ${user.lastName}'.trim(),
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: palette.textPrimary,
                    letterSpacing: -0.3,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: 8),
              _buildRolePill(user.role, palette),
            ],
          ),
          const SizedBox(height: 4),

          // Email
          if (user.email.isNotEmpty)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.mail_outline_rounded,
                  size: 14,
                  color: palette.textSecondary,
                ),
                const SizedBox(width: 5),
                Text(
                  user.email,
                  style: TextStyle(
                    fontSize: 13,
                    color: palette.textSecondary,
                  ),
                ),
              ],
            ),

          // Headline / Bio Pill
          const SizedBox(height: 12),
          ZoomTapAnimation(
            onTap: () => context.push(RoutesPath.editProfileInformation),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: palette.iconTile,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.format_quote_rounded,
                    size: 14,
                    color: primaryColor,
                  ),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      (user.headline != null && user.headline!.isNotEmpty)
                          ? user.headline!
                          : (user.bio != null && user.bio!.isNotEmpty)
                              ? user.bio!
                              : 'Tap to add your developer headline & bio...',
                      style: TextStyle(
                        fontSize: 12,
                        fontStyle: FontStyle.italic,
                        color: (user.headline?.isNotEmpty == true || user.bio?.isNotEmpty == true)
                            ? palette.textPrimary
                            : palette.textMuted,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRolePill(String role, AppPalette palette) {
    final bg = palette.accentSoft;
    final fg = palette.accent;
    final IconData icon;

    switch (role.toUpperCase()) {
      case 'ADMIN':
      case 'SUPER_ADMIN':
        icon = Icons.shield_rounded;
        break;
      case 'INSTRUCTOR':
        icon = Icons.school_rounded;
        break;
      default:
        icon = Icons.code_rounded;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 11, color: fg),
          const SizedBox(width: 4),
          Text(
            role.isNotEmpty ? role.toUpperCase() : 'STUDENT',
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.bold,
              color: fg,
              letterSpacing: 0.5,
            ),
          ),
        ],
      ),
    );
  }
}

