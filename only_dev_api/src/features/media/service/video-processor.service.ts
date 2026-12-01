import { Injectable, Logger } from '@nestjs/common';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { StorageService } from '../../storage/service/storage.service.js';
import { CoursesService } from '../../courses/service/courses.service.js';
import { RedisService } from '../../../common/redis/redis.service.js';
import { FEED_CACHE_KEY } from '../../feed/service/feed.service.js';
import { buildHlsArgs, buildPosterArgs, contentTypeFor } from '../ffmpeg/hls-ladder.js';
import { VideoJobAttempt, VideoJobData } from '../media.constants.js';
import { FfmpegRunner } from './ffmpeg-runner.service.js';
import { LessonVideoRepository } from './lesson-video.repository.js';

export type VideoJobResult =
  | { status: 'ready'; hlsUrl: string; thumbnailUrl: string; durationSeconds: number; files: number }
  | { status: 'skipped'; reason: string };

/**
 * One HLS job: download the upload, probe, encode a 360/540/720p fMP4 ladder
 * + poster, upload to `videos/<lectureId>/hls/<version>/`, mark the lesson
 * 'ready' and drop the feed cache. Runs in the worker (BullMQ) or inline.
 */
@Injectable()
export class VideoProcessorService {
  private readonly logger = new Logger(VideoProcessorService.name);

  constructor(
    private readonly lessons: LessonVideoRepository,
    private readonly storage: StorageService,
    private readonly ffmpeg: FfmpegRunner,
    private readonly redis: RedisService,
    private readonly courses: CoursesService,
  ) {}

  async process(data: VideoJobData, attempt: VideoJobAttempt): Promise<VideoJobResult> {
    const lesson = await this.lessons.find(data.lectureId);
    if (!lesson) return { status: 'skipped', reason: 'lesson no longer exists' };

    const workDir = await mkdtemp(join(tmpdir(), `hls-${data.lectureId}-`));
    try {
      if (!data.keepLive) await this.lessons.setStatus(data.lectureId, 'processing');

      const input = join(workDir, 'source');
      const outDir = join(workDir, 'out');
      await this.storage.downloadToFile(data.sourceUrl, input);
      const source = await this.ffmpeg.probe(input);
      await this.ffmpeg.ffmpegRun(buildHlsArgs(input, outDir, source));
      await this.ffmpeg.ffmpegRun(buildPosterArgs(input, join(outDir, 'poster.jpg')));

      // Versioned prefix: every file can be cached forever (immutable), and a
      // re-process never serves a mix of old and new segments.
      const prefix = `videos/${data.lectureId}/hls/${Date.now().toString(36)}`;
      const files = await listFiles(outDir);
      const upload = (file: string) => {
        const rel = relative(outDir, file).split('\\').join('/');
        return this.storage.uploadFile(`${prefix}/${rel}`, file, contentTypeFor(rel));
      };
      // Segments / init / poster in parallel, playlists last: a client can
      // never fetch a playlist whose segments are not uploaded yet.
      const media = files.filter((f) => !f.endsWith('.m3u8'));
      const playlists = files.filter((f) => f.endsWith('.m3u8'));
      await mapLimit(media, UPLOAD_CONCURRENCY, upload);
      await mapLimit(playlists, UPLOAD_CONCURRENCY, upload);

      const result = {
        hlsUrl: this.storage.publicUrlFor(`${prefix}/master.m3u8`),
        thumbnailUrl: this.storage.publicUrlFor(`${prefix}/poster.jpg`),
        durationSeconds: source.durationSeconds,
      };
      const updated = await this.lessons.markReady(data.lectureId, result);
      if (!updated) return { status: 'skipped', reason: 'lesson deleted while processing' };

      await this.redis.del(FEED_CACHE_KEY);
      await this.courses.recalculateCourseStats(lesson.courseId).catch((e) =>
        this.logger.warn(`Course stats refresh failed for ${lesson.courseId}: ${e.message}`),
      );
      this.logger.log(`Lesson ${data.lectureId} ready: ${files.length} files under ${prefix}`);
      return { status: 'ready', ...result, files: files.length };
    } catch (err: any) {
      const message = err?.message ?? String(err);
      const isFinal = attempt.attempt >= attempt.maxAttempts;
      this.logger.warn(
        `Lesson ${data.lectureId} attempt ${attempt.attempt}/${attempt.maxAttempts} failed: ${message}`,
      );
      if (isFinal) {
        await this.lessons.markFailed(data.lectureId, message, data.keepLive);
      }
      throw err;
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }
}

/** Parallel R2 PUTs per job (a 3-minute 720p video is ~280 files). */
const UPLOAD_CONCURRENCY = 8;

async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<unknown>): Promise<void> {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await fn(item);
    }
  });
  await Promise.all(workers);
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => join((e as any).parentPath ?? (e as any).path ?? dir, e.name));
}
