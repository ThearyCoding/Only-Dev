import 'package:better_player/better_player.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/features/courses/provider/course_content_notifier.dart';

PlayerAsmsTrack _track(String id, {int? height, int? bitrate}) =>
    PlayerAsmsTrack(id, null, height, bitrate, null, null, null);

void main() {
  group('lowestQualityTrack', () {
    test('picks the lowest bitrate HLS level', () {
      final tracks = [
        _track('720', height: 720, bitrate: 2800000),
        _track('360', height: 360, bitrate: 800000),
        _track('540', height: 540, bitrate: 1400000),
      ];
      expect(lowestQualityTrack(tracks)?.id, '360');
    });

    test('ignores the auto placeholder', () {
      final tracks = [
        PlayerAsmsTrack.defaultTrack(),
        _track('540', height: 540, bitrate: 1400000),
      ];
      expect(lowestQualityTrack(tracks)?.id, '540');
    });

    test('falls back to height when bitrate is missing', () {
      final tracks = [
        _track('720', height: 720),
        _track('360', height: 360),
      ];
      expect(lowestQualityTrack(tracks)?.id, '360');
    });

    test('returns null for MP4 (no levels)', () {
      expect(lowestQualityTrack(const []), isNull);
      expect(lowestQualityTrack([PlayerAsmsTrack.defaultTrack()]), isNull);
    });
  });

  test('listen-only is off by default and survives copyWith', () {
    const state = CourseContentState();
    expect(state.isListenOnly, isFalse);
    final on = state.copyWith(isListenOnly: true);
    expect(on.isListenOnly, isTrue);
    expect(on.copyWith(activeTabIndex: 1).isListenOnly, isTrue);
  });
}
