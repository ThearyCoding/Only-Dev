import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService } from '../../storage/service/storage.service.js';
import { LessonVideoRepository } from './lesson-video.repository.js';
import { resolveDriver } from './video-queue.service.js';

const HOUR_MS = 60 * 60 * 1000;
/** Lessons re-processed within this window are checked by the hourly sweep. */
const SWEEP_LOOKBACK_MS = 7 * 24 * HOUR_MS;

/** `…/videos/<lectureId>/hls/<version>/master.m3u8` → its parts (any host). */
export function parseHlsUrl(url: string): { lectureId: string; version: string } | null {
  let path: string;
  try {
    path = new URL(url).pathname;
  } catch {
    return null;
  }
  const m = /\/videos\/([a-f0-9]{24})\/hls\/([a-z0-9]+)\/master\.m3u8$/.exec(path);
  return m ? { lectureId: m[1], version: m[2] } : null;
}

/** Versions are `Date.now().toString(36)` at encode time. */
export function versionTime(version: string): number {
  // Strict: parseInt alone would read "not-a-version" as the number "not".
  if (!/^[a-z0-9]{6,12}$/.test(version)) return NaN;
  return Number.parseInt(version, 36);
}

/**
 * Versions of a lesson that may be deleted: older than the current one, and
 * the current one has been live for longer than [graceMs] (so nobody is still
 * playing an old playlist). Newer versions (an upload in progress) are kept.
 */
export function staleVersions(current: string, existing: string[], now: number, graceMs: number): string[] {
  const currentTime = versionTime(current);
  if (!Number.isFinite(currentTime) || now - currentTime < graceMs) return [];
  return existing.filter((v) => {
    const t = versionTime(v);
    return v !== current && Number.isFinite(t) && t < currentTime;
  });
}

export interface CleanupReport {
  lessons: number;
  deletedVersions: number;
  deletedFiles: number;
}

/**
 * Deletes HLS versions replaced by a re-process (Phase 5): every conversion
 * writes a new `videos/<lectureId>/hls/<version>/` folder and the old one
 * would otherwise stay in R2 forever. Runs hourly in the media worker (and in
 * the API with the inline driver); `npm run videos:cleanup-hls` on demand.
 */
@Injectable()
export class HlsCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(HlsCleanupService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly config: ConfigService,
    private readonly lessons: LessonVideoRepository,
    private readonly storage: StorageService,
  ) {}

  get graceMs(): number {
    const hours = Number(this.config.get('MEDIA_HLS_RETENTION_HOURS', 24));
    return (Number.isFinite(hours) && hours >= 0 ? hours : 24) * HOUR_MS;
  }

  onModuleInit(): void {
    // The worker starts its own schedule; with the inline driver the API
    // process is the worker. Never in unit tests.
    if (resolveDriver(this.config) === 'inline' && !process.env.VITEST) this.startSchedule();
  }

  onModuleDestroy(): void {
    this.stopSchedule();
  }

  startSchedule(intervalMs = HOUR_MS): void {
    if (this.timer) return;
    const run = () =>
      this.sweep({ since: new Date(Date.now() - SWEEP_LOOKBACK_MS) }).catch((e) =>
        this.logger.warn(`HLS cleanup sweep failed: ${e.message}`),
      );
    this.timer = setInterval(run, intervalMs);
    this.timer.unref(); // never keeps a CLI / shutting-down process alive
  }

  stopSchedule(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** [since]: only lessons processed after it (omit for every lesson). */
  async sweep(options: { since?: Date; graceMs?: number; now?: number } = {}): Promise<CleanupReport> {
    const now = options.now ?? Date.now();
    const graceMs = options.graceMs ?? this.graceMs;
    const report: CleanupReport = { lessons: 0, deletedVersions: 0, deletedFiles: 0 };

    for (const lesson of await this.lessons.findProcessed(options.since)) {
      const current = parseHlsUrl(lesson.hlsUrl);
      if (!current || current.lectureId !== lesson.lectureId) continue;
      report.lessons++;

      const root = `videos/${lesson.lectureId}/hls/`;
      const existing = (await this.storage.listSubPrefixes(root)).map((p) => p.slice(root.length).replace(/\/$/, ''));
      for (const version of staleVersions(current.version, existing, now, graceMs)) {
        const files = await this.storage.deletePrefix(`${root}${version}/`);
        report.deletedVersions++;
        report.deletedFiles += files;
        this.logger.log(`Deleted old HLS version ${root}${version}/ (${files} files)`);
      }
    }
    return report;
  }
}
