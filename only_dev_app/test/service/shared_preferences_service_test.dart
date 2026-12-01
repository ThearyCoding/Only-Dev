import 'package:flutter_test/flutter_test.dart';
import 'package:only_dev_app/service/shared/shared_preferences_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final service = SharedPreferencesService(userId: () => 'u1');

  Future<void> save(String url, String lectureId, int position) => service
      .saveVideoProgress(url, 'sec1', 0, lectureId, 2, position, 300, 'c1');

  setUp(() => SharedPreferences.setMockInitialValues({}));

  test('progress survives the lesson switching from MP4 to HLS', () async {
    await save('https://cdn/l1/fast.mp4', 'l1', 95);

    final progress = await service.getSavedVideoProgress(
      'https://cdn/l1/hls/abc/master.m3u8',
      lectureId: 'l1',
    );
    expect(progress?['position'], 95);
    expect(progress?['lectureId'], 'l1');
  });

  test('entries saved before per-lesson keys are found by their lecture id',
      () async {
    // Format written by older app versions: only the URL key.
    SharedPreferences.setMockInitialValues({
      'u1_https://cdn/old.mp4_progress': [
        'sec1',
        '0',
        'l9',
        '1',
        '42',
        '120',
        'c1'
      ],
      'u2_https://cdn/other.mp4_progress': [
        'sec1',
        '0',
        'l9',
        '1',
        '7',
        '120',
        'c1'
      ],
    });

    final progress = await service.getSavedVideoProgress(
      'https://cdn/new/master.m3u8',
      lectureId: 'l9',
    );
    expect(progress?['position'], 42, reason: 'only this user\'s entries');
  });

  test('without a lecture id the URL key is still used', () async {
    await save('https://cdn/l1/fast.mp4', 'l1', 12);
    final progress =
        await service.getSavedVideoProgress('https://cdn/l1/fast.mp4');
    expect(progress?['position'], 12);
    expect(
        await service.getSavedVideoProgress('https://cdn/unknown.mp4'), isNull);
  });

  test('the newest save for a lesson wins over an older URL entry', () async {
    await save('https://cdn/l1/fast.mp4', 'l1', 10);
    await save('https://cdn/l1/hls/v2/master.m3u8', 'l1', 200);
    final progress = await service.getSavedVideoProgress(
      'https://cdn/l1/fast.mp4',
      lectureId: 'l1',
    );
    expect(progress?['position'], 200);
  });
}
