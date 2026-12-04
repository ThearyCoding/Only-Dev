import 'package:material_ui/material_ui.dart';
import 'package:only_dev_app/theme/app_palette.dart';

class ProfileMenuGroup extends StatelessWidget {
  final String? title;
  final List<Widget> items;

  const ProfileMenuGroup({
    super.key,
    this.title,
    required this.items,
  });

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title != null && title!.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 8, top: 12),
            child: Text(
              title!.toUpperCase(),
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.8,
                color: palette.textSecondary,
              ),
            ),
          ),
        ],
        Container(
          decoration: palette.cardDecoration(),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: Column(
              children: [
                for (int i = 0; i < items.length; i++) ...[
                  items[i],
                  if (i < items.length - 1)
                    Divider(
                      height: 1,
                      thickness: 1,
                      indent: 66,
                      endIndent: 14,
                      color: palette.divider,
                    ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
