import 'dart:async';

import 'package:material_ui/material_ui.dart';

/// Endless, auto-playing horizontal carousel built on [PageView]
/// (replaces the carousel_slider package for the home banners).
///
/// Auto-play pauses while the user drags and restarts afterwards.
class AppAutoCarousel extends StatefulWidget {
  final int itemCount;
  final IndexedWidgetBuilder itemBuilder;
  final double height;
  final Duration interval;
  final Duration animationDuration;
  final Curve curve;

  const AppAutoCarousel({
    super.key,
    required this.itemCount,
    required this.itemBuilder,
    required this.height,
    this.interval = const Duration(seconds: 4),
    this.animationDuration = const Duration(milliseconds: 800),
    this.curve = Curves.fastOutSlowIn,
  });

  @override
  State<AppAutoCarousel> createState() => _AppAutoCarouselState();
}

class _AppAutoCarouselState extends State<AppAutoCarousel> {
  // Start far from 0 so the user can swipe backwards "endlessly".
  static const _startPage = 10000;
  final PageController _controller = PageController(initialPage: _startPage);
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startAutoPlay();
  }

  @override
  void didUpdateWidget(AppAutoCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.itemCount != widget.itemCount ||
        oldWidget.interval != widget.interval) {
      _startAutoPlay();
    }
  }

  void _startAutoPlay() {
    _timer?.cancel();
    if (widget.itemCount < 2) return;
    _timer = Timer.periodic(widget.interval, (_) {
      if (!mounted || !_controller.hasClients) return;
      _controller.nextPage(
        duration: widget.animationDuration,
        curve: widget.curve,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.itemCount == 0) return SizedBox(height: widget.height);
    if (widget.itemCount == 1) {
      return SizedBox(
        height: widget.height,
        child: widget.itemBuilder(context, 0),
      );
    }

    return SizedBox(
      height: widget.height,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (n is ScrollStartNotification && n.dragDetails != null) {
            _timer?.cancel();
          } else if (n is ScrollEndNotification) {
            _startAutoPlay();
          }
          return false;
        },
        child: PageView.builder(
          controller: _controller,
          itemBuilder: (context, index) =>
              widget.itemBuilder(context, index % widget.itemCount),
        ),
      ),
    );
  }
}
