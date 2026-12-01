import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { Subscription } from 'rxjs';
import { CoursesService } from '../../courses/service/courses.service.js';
import {
  VIDEO_JOB_ATTEMPTS,
  VIDEO_JOB_BACKOFF_MS,
  VIDEO_PROCESSING_QUEUE,
  VideoJobData,
} from '../media.constants.js';
import { LessonVideoRepository } from './lesson-video.repository.js';
import { VideoProcessorService } from './video-processor.service.js';

export type MediaQueueDriver = 'bullmq' | 'inline';

export interface EnqueueResult {
  lectureId: string;
  status: 'processing' | 'queued';
  driver: MediaQueueDriver;
  jobId: string;
}

/** BullMQ connection options from REDIS_HOST / REDIS_PORT / REDIS_PASSWORD. */
export function bullConnection(config: ConfigService) {
  return {
    host: config.get<string>('REDIS_HOST', 'localhost'),
    port: Number(config.get<number>('REDIS_PORT', 6379)),
    password: config.get<string>('REDIS_PASSWORD') || undefined,
    maxRetriesPerRequest: null,
  };
}

/**
 * Producer for HLS jobs.
 *
 * - `bullmq` (default for uat / production): jobs go to Redis and the
 *   separate `media-worker` process (Dockerfile.worker, with ffmpeg) runs them.
 * - `inline` (default for local dev, no Redis needed): the same processor runs
 *   inside this process with the same retry policy.
 * Override with MEDIA_QUEUE_DRIVER.
 */
@Injectable()
export class VideoQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(VideoQueueService.name);
  private queue?: Queue<VideoJobData>;
  private subscription?: Subscription;
  private readonly inlineJobs = new Set<Promise<void>>();
  /** Inline jobs run one after another (ffmpeg is CPU-heavy). */
  private inlineTail: Promise<void> = Promise.resolve();
  driver: MediaQueueDriver = 'inline';

  /** Inline retry delays (BullMQ uses VIDEO_JOB_BACKOFF_MS exponential). */
  inlineBackoffMs = [5_000, 10_000];

  constructor(
    private readonly config: ConfigService,
    private readonly lessons: LessonVideoRepository,
    private readonly processor: VideoProcessorService,
    @Optional() private readonly courses?: CoursesService,
  ) {}

  onModuleInit(): void {
    this.driver = resolveDriver(this.config);
    if (this.driver === 'bullmq') {
      this.queue = new Queue<VideoJobData>(VIDEO_PROCESSING_QUEUE, {
        connection: bullConnection(this.config),
      });
    }
    // New lessons with an upload are processed automatically.
    this.subscription = this.courses?.lessonVideoAdded$.subscribe((lectureId) => {
      this.enqueue(lectureId).catch((e) =>
        this.logger.warn(`Auto-processing lesson ${lectureId} failed to enqueue: ${e.message}`),
      );
    });
    this.logger.log(`Video processing queue driver: ${this.driver}`);
  }

  async onModuleDestroy(): Promise<void> {
    this.subscription?.unsubscribe();
    await this.queue?.close();
  }

  async enqueue(lectureId: string): Promise<EnqueueResult> {
    const lesson = await this.lessons.find(lectureId);
    if (!lesson) throw new NotFoundException('Lesson not found');
    if (lesson.type !== 'video' || !lesson.video.rawUrl) {
      throw new BadRequestException('Lesson has no uploaded video to process');
    }

    const data: VideoJobData = {
      lectureId,
      sourceUrl: lesson.video.rawUrl,
      keepLive: lesson.video.status === undefined || lesson.video.status === null,
    };
    if (!data.keepLive) await this.lessons.setStatus(lectureId, 'processing');

    const jobId = `lesson-${lectureId}-${Date.now()}`;
    if (this.driver === 'bullmq' && this.queue) {
      await this.queue.add('process', data, {
        jobId,
        attempts: VIDEO_JOB_ATTEMPTS,
        backoff: { type: 'exponential', delay: VIDEO_JOB_BACKOFF_MS },
        removeOnComplete: 100,
        removeOnFail: 500,
      });
      return { lectureId, status: 'queued', driver: this.driver, jobId };
    }

    const job: Promise<void> = (this.inlineTail = this.inlineTail.then(() => this.runInline(data))).finally(
      () => this.inlineJobs.delete(job),
    );
    this.inlineJobs.add(job);
    return { lectureId, status: 'processing', driver: this.driver, jobId };
  }

  /** Resolves when every inline job has finished (used by the backfill CLI). */
  async drain(): Promise<void> {
    while (this.inlineJobs.size > 0) {
      await Promise.allSettled(this.inlineJobs);
    }
  }

  private async runInline(data: VideoJobData): Promise<void> {
    for (let attempt = 1; attempt <= VIDEO_JOB_ATTEMPTS; attempt++) {
      try {
        await this.processor.process(data, { attempt, maxAttempts: VIDEO_JOB_ATTEMPTS });
        return;
      } catch {
        if (attempt === VIDEO_JOB_ATTEMPTS) return; // processor marked it failed
        const delay = this.inlineBackoffMs[attempt - 1] ?? this.inlineBackoffMs.at(-1) ?? 0;
        await new Promise((r) => setTimeout(r, delay));
      }
    }
  }
}

export function resolveDriver(config: ConfigService): MediaQueueDriver {
  const explicit = config.get<string>('MEDIA_QUEUE_DRIVER');
  if (explicit === 'bullmq' || explicit === 'inline') return explicit;
  const env = config.get<string>('NODE_ENV') ?? process.env.NODE_ENV;
  return env === 'production' || env === 'uat' ? 'bullmq' : 'inline';
}
