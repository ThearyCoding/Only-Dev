import { describe, it, expect, beforeEach, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { VideoProcessorService } from './video-processor.service.js';
import { FEED_CACHE_KEY } from '../../feed/service/feed.service.js';

const job = { lectureId: 'lesson1', sourceUrl: 'https://cdn/raw.mp4', keepLive: false };

describe('VideoProcessorService', () => {
  let lessons: any;
  let storage: any;
  let ffmpeg: any;
  let redis: any;
  let courses: any;
  let service: VideoProcessorService;
  let workDirs: string[];

  beforeEach(() => {
    workDirs = [];
    lessons = {
      find: vi.fn().mockResolvedValue({ lectureId: 'lesson1', courseId: 'course1', type: 'video', video: {} }),
      setStatus: vi.fn().mockResolvedValue(true),
      markReady: vi.fn().mockResolvedValue(true),
      markFailed: vi.fn().mockResolvedValue(true),
    };
    storage = {
      downloadToFile: vi.fn(async (_url: string, dest: string) => {
        workDirs.push(dirname(dest));
        await writeFile(dest, 'raw');
      }),
      uploadFile: vi.fn().mockResolvedValue('https://cdn/x'),
      publicUrlFor: vi.fn((key: string) => `https://cdn/${key}`),
    };
    ffmpeg = {
      probe: vi.fn().mockResolvedValue({ width: 1280, height: 720, durationSeconds: 61, hasAudio: true }),
      // Fake ffmpeg: write what the real one would.
      ffmpegRun: vi.fn(async (args: string[]) => {
        const last = args.at(-1)!;
        if (last.endsWith('poster.jpg')) {
          await writeFile(last, 'jpg');
          return;
        }
        const out = dirname(dirname(last));
        await mkdir(join(out, 'v0'), { recursive: true });
        await writeFile(join(out, 'master.m3u8'), '#EXTM3U');
        await writeFile(join(out, 'v0', 'index.m3u8'), '#EXTM3U');
        await writeFile(join(out, 'v0', 'init.mp4'), 'init');
        await writeFile(join(out, 'v0', 'seg_000.m4s'), 'seg');
      }),
    };
    redis = { del: vi.fn().mockResolvedValue(undefined) };
    courses = { recalculateCourseStats: vi.fn().mockResolvedValue(undefined) };
    service = new VideoProcessorService(lessons, storage, ffmpeg, redis, courses);
  });

  it('encodes, uploads under a versioned prefix, marks ready and drops the feed cache', async () => {
    const result = await service.process(job, { attempt: 1, maxAttempts: 3 });

    expect(lessons.setStatus).toHaveBeenCalledWith('lesson1', 'processing');
    expect(result.status).toBe('ready');
    const keys: string[] = storage.uploadFile.mock.calls.map((c: any[]) => c[0]);
    expect(keys).toHaveLength(5);
    for (const k of keys) expect(k).toMatch(/^videos\/lesson1\/hls\/[a-z0-9]+\//);
    // Playlists are uploaded after the media they reference.
    expect(keys.slice(-2).every((k) => k.endsWith('.m3u8'))).toBe(true);
    const types = Object.fromEntries(storage.uploadFile.mock.calls.map((c: any[]) => [c[0].split('/').pop(), c[2]]));
    expect(types['master.m3u8']).toBe('application/vnd.apple.mpegurl');
    expect(types['seg_000.m4s']).toBe('video/iso.segment');

    const prefix = keys[0].split('/').slice(0, 4).join('/');
    expect(lessons.markReady).toHaveBeenCalledWith('lesson1', {
      hlsUrl: `https://cdn/${prefix}/master.m3u8`,
      thumbnailUrl: `https://cdn/${prefix}/poster.jpg`,
      durationSeconds: 61,
    });
    expect(redis.del).toHaveBeenCalledWith(FEED_CACHE_KEY);
    expect(courses.recalculateCourseStats).toHaveBeenCalledWith('course1');
    expect(workDirs.every((d) => !existsSync(d))).toBe(true); // temp dir removed
  });

  it('does not touch the status of a legacy (live) lesson while processing', async () => {
    await service.process({ ...job, keepLive: true }, { attempt: 1, maxAttempts: 3 });
    expect(lessons.setStatus).not.toHaveBeenCalled();
    expect(lessons.markReady).toHaveBeenCalled();
  });

  it('rethrows without marking failed on a non-final attempt (so it is retried)', async () => {
    ffmpeg.probe.mockRejectedValue(new Error('corrupt file'));
    await expect(service.process(job, { attempt: 1, maxAttempts: 3 })).rejects.toThrow('corrupt file');
    expect(lessons.markFailed).not.toHaveBeenCalled();
    expect(lessons.markReady).not.toHaveBeenCalled();
    expect(redis.del).not.toHaveBeenCalled();
    expect(workDirs.every((d) => !existsSync(d))).toBe(true);
  });

  it('marks failed with the error on the final attempt', async () => {
    ffmpeg.probe.mockRejectedValue(new Error('corrupt file'));
    await expect(service.process(job, { attempt: 3, maxAttempts: 3 })).rejects.toThrow();
    expect(lessons.markFailed).toHaveBeenCalledWith('lesson1', 'corrupt file', false);
  });

  it('keeps a legacy lesson live on final failure', async () => {
    ffmpeg.probe.mockRejectedValue(new Error('boom'));
    await expect(service.process({ ...job, keepLive: true }, { attempt: 3, maxAttempts: 3 })).rejects.toThrow();
    expect(lessons.markFailed).toHaveBeenCalledWith('lesson1', 'boom', true);
  });

  it('skips a lesson that was deleted', async () => {
    lessons.find.mockResolvedValue(null);
    const result = await service.process(job, { attempt: 1, maxAttempts: 3 });
    expect(result).toEqual({ status: 'skipped', reason: 'lesson no longer exists' });
    expect(storage.downloadToFile).not.toHaveBeenCalled();
  });
});
