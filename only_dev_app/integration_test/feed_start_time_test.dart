// Feed video start-time measurement (Phase 0 / Phase 6 of
// docs/video_fast_start_plan.md). Needs the local API (npm run start:dev)
// and network access. Not part of `flutter test`; run on a simulator:
//
//   fvm flutter test integration_test/feed_start_time_test.dart -d <device-id>
//
// For a "cold" run (empty video cache) uninstall the app first:
//   xcrun simctl uninstall <device-id> com.onlydev.app.dev
//
// Look for the `BASELINE` lines in the output.
import 'dart:async';

import 'package:better_player/better_player.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:only_dev_app/core/config/app_config.dart';
import 'package:only_dev_app/di/dependency_injection.dart';
import 'package:only_dev_app/features/feed/provider/feed_provider.dart';
import 'package:only_dev_app/firebase_options.dart';
import 'package:only_dev_app/my_app.dart';
import 'package:only_dev_app/utils/easy_loading_configure_utils.dart';

void mark(String m) => debugPrint('BASELINE $m');

Future<void> wait(WidgetTester t, int ms) async {
  final end = DateTime.now().add(Duration(milliseconds: ms));
  while (DateTime.now().isBefore(end)) {
    await t.pump(const Duration(milliseconds: 16));
  }
}

/// Pumps until the active feed player is playing and its position has moved
/// past [minPos] (i.e. frames are actually being rendered). Returns elapsed ms
/// or -1 on timeout.
Future<int> untilPlaying(
  WidgetTester t,
  BetterPlayerFeedController c, {
  int timeoutMs = 20000,
}) async {
  final sw = Stopwatch()..start();
  while (sw.elapsedMilliseconds < timeoutMs) {
    await t.pump(const Duration(milliseconds: 16));
    final v = c.activeController?.videoPlayerValue;
    if (v != null &&
        v.initialized &&
        v.isPlaying &&
        v.position > const Duration(milliseconds: 100)) {
      return sw.elapsedMilliseconds;
    }
  }
  return -1;
}

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  binding.framePolicy = LiveTestWidgetsFlutterBindingFramePolicy.fullyLive;

  testWidgets('feed baseline', (tester) async {
    AppConfig.initialize(AppConfig.dev);
    await Firebase.initializeApp(
        options: DefaultFirebaseOptions.currentPlatform);
    await setupLocator();
    configEasyLoading();
    await tester.pumpWidget(const ProviderScope(child: MyApp()));
    await wait(tester, 4000);

    // ---- Cold start: tap Feed tab -> first video playing ----
    final total = Stopwatch()..start();
    await tester.tap(find.text('Feed'));
    BetterPlayerFeedController? c;
    while (c == null && total.elapsedMilliseconds < 20000) {
      await tester.pump(const Duration(milliseconds: 16));
      final el = find.byType(BetterPlayerFeed).evaluate();
      if (el.isNotEmpty) {
        c = ProviderScope.containerOf(el.first)
            .read(feedNotifierProvider)
            .controller;
      }
    }
    final apiMs = total.elapsedMilliseconds;
    expect(c, isNotNull, reason: 'feed never loaded');
    final metrics = <PlayerFeedItemMetrics>[];
    final sub = c!.metricsStream.listen(metrics.add);
    final firstPlayMs = await untilPlaying(tester, c);
    mark('COLD tab->feedReady=${apiMs}ms tab->firstPlaying=${total.elapsedMilliseconds}ms '
        '(player part=${firstPlayMs}ms)');

    // ---- Swipes: fling -> next video playing ----
    final swipeMs = <int>[];
    // 12 swipes cross the first `/feed` page (10 items), so appending the
    // next page while playing is measured too (Phase 3). Before Phase 3: 8.
    const swipes = 12;
    for (var i = 0; i < swipes; i++) {
      await wait(tester, 4000); // "watch" a bit, lets preloading happen
      if (c.currentIndex >= c.entries.length - 1) break; // end of feed
      final from = c.currentIndex;
      await tester.fling(find.byType(PageView), const Offset(0, -500), 2000);
      final sw = Stopwatch()..start();
      while (c.currentIndex == from && sw.elapsedMilliseconds < 3000) {
        await tester.pump(const Duration(milliseconds: 16));
      }
      final ms = await untilPlaying(tester, c);
      final total = ms < 0 ? -1 : sw.elapsedMilliseconds;
      swipeMs.add(total);
      mark('SWIPE ${from}->${c.currentIndex} playing_after=${total}ms '
          'url=${c.entries[c.currentIndex].dataSource.url}');
    }
    // Leave the last item so its metrics are emitted too.
    await tester.tap(find.text('Home'));
    await wait(tester, 1500);
    await sub.cancel();

    for (final m in metrics) {
      mark('METRIC #${m.index} ttff=${m.timeToFirstFrame?.inMilliseconds ?? -1}ms '
          'preloaded=${m.wasPreloaded} rebuffers=${m.rebufferCount} '
          'rebufferMs=${m.rebufferDuration.inMilliseconds}'
          '${m.errorMessage != null ? ' error=${m.errorMessage}' : ''}');
    }
    final ok = swipeMs.where((v) => v >= 0).toList()..sort();
    final median = ok.isEmpty ? -1 : ok[ok.length ~/ 2];
    mark('SUMMARY swipes=${swipeMs.length} timeouts=${swipeMs.where((v) => v < 0).length} '
        'median=${median}ms min=${ok.isEmpty ? -1 : ok.first}ms max=${ok.isEmpty ? -1 : ok.last}ms');
  });
}
