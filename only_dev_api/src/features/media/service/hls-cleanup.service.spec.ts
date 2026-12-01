import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HlsCleanupService, parseHlsUrl, staleVersions, versionTime } from './hls-cleanup.service.js';

const HOUR = 3_600_000;
const v = (t: number) => t.toString(36);
const LESSON = '6b0d4bf736b3ae9434ca6323';
const url = (version: string, host = 'https://pub-x.r2.dev') =>
  `${host}/videos/${LESSON}/hls/${version}/master.m3u8`;

describe('parseHlsUrl / versionTime', () => {
  it('reads lecture id and version from any host', () => {
    expect(parseHlsUrl(url('mx44c9ss'))).toEqual({ lectureId: LESSON, version: 'mx44c9ss' });
    expect(parseHlsUrl(url('mx44c9ss', 'https://media.example.com'))?.version).toBe('mx44c9ss');
    expect(parseHlsUrl('https://cdn/videos/oceans/fast.mp4')).toBeNull();
    expect(parseHlsUrl('not a url')).toBeNull();
  });

  it('decodes the base-36 timestamp a version is named after', () => {
    expect(versionTime(v(1_764_550_000_000))).toBe(1_764_550_000_000);
  });
});

describe('staleVersions', () => {
  const now = 1_800_000_000_000;
  const current = v(now - 48 * HOUR);

  it('returns versions older than the current one once the grace period passed', () => {
    const older = v(now - 72 * HOUR);
    const newer = v(now - 1 * HOUR); // a re-process still uploading
    expect(staleVersions(current, [older, current, newer], now, 24 * HOUR)).toEqual([older]);
  });

  it('keeps everything while the current version is within the grace period', () => {
    const fresh = v(now - 2 * HOUR);
    expect(staleVersions(fresh, [v(now - 72 * HOUR), fresh], now, 24 * HOUR)).toEqual([]);
  });

  it('ignores folders that are not versions', () => {
    expect(staleVersions(current, ['not-a-version!', current], now, 0)).toEqual([]);
  });
});

describe('HlsCleanupService.sweep', () => {
  const now = 1_800_000_000_000;
  let lessons: any;
  let storage: any;
  let service: HlsCleanupService;

  beforeEach(() => {
    const current = v(now - 48 * HOUR);
    lessons = {
      findProcessed: vi.fn().mockResolvedValue([
        { lectureId: LESSON, hlsUrl: url(current) },
        { lectureId: 'aaaaaaaaaaaaaaaaaaaaaaaa', hlsUrl: 'https://cdn/videos/legacy/fast.mp4' },
      ]),
    };
    storage = {
      listSubPrefixes: vi.fn().mockResolvedValue([
        `videos/${LESSON}/hls/${v(now - 96 * HOUR)}/`,
        `videos/${LESSON}/hls/${current}/`,
      ]),
      deletePrefix: vi.fn().mockResolvedValue(284),
    };
    const config = { get: vi.fn((_k: string, def?: unknown) => def) };
    service = new HlsCleanupService(config as any, lessons, storage);
  });

  it('deletes only the replaced version folder of converted lessons', async () => {
    const report = await service.sweep({ now });

    expect(storage.listSubPrefixes).toHaveBeenCalledTimes(1);
    expect(storage.listSubPrefixes).toHaveBeenCalledWith(`videos/${LESSON}/hls/`);
    expect(storage.deletePrefix).toHaveBeenCalledTimes(1);
    expect(storage.deletePrefix).toHaveBeenCalledWith(`videos/${LESSON}/hls/${v(now - 96 * HOUR)}/`);
    expect(report).toEqual({ lessons: 1, deletedVersions: 1, deletedFiles: 284 });
  });

  it('respects a longer grace period', async () => {
    const report = await service.sweep({ now, graceMs: 72 * HOUR });
    expect(storage.deletePrefix).not.toHaveBeenCalled();
    expect(report.deletedVersions).toBe(0);
  });

  it('passes the lookback window to the repository', async () => {
    const since = new Date(now - 7 * 24 * HOUR);
    await service.sweep({ now, since });
    expect(lessons.findProcessed).toHaveBeenCalledWith(since);
  });
});
