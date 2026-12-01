// Separate process that runs HLS jobs from the BullMQ `video-processing`
// queue (encoding is CPU-heavy, keep it out of the API). Needs ffmpeg/ffprobe
// (see Dockerfile.worker) and Redis.
//
//   npm run worker:dev     # local, NODE_ENV=development (needs Redis)
//   node dist/media-worker.js
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Worker } from 'bullmq';
import { AppModule } from './app.module.js';
import { VIDEO_JOB_ATTEMPTS, VIDEO_PROCESSING_QUEUE, VideoJobData } from './features/media/media.constants.js';
import { VideoProcessorService } from './features/media/service/video-processor.service.js';
import { HlsCleanupService } from './features/media/service/hls-cleanup.service.js';
import { bullConnection } from './features/media/service/video-queue.service.js';

async function bootstrap() {
  const logger = new Logger('MediaWorker');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  const config = app.get(ConfigService);
  const processor = app.get(VideoProcessorService);
  const concurrency = Number(config.get('MEDIA_WORKER_CONCURRENCY', 1)) || 1;

  const worker = new Worker<VideoJobData>(
    VIDEO_PROCESSING_QUEUE,
    (job) =>
      processor.process(job.data, {
        attempt: job.attemptsMade + 1,
        maxAttempts: job.opts.attempts ?? VIDEO_JOB_ATTEMPTS,
      }),
    { connection: bullConnection(config), concurrency },
  );
  worker.on('completed', (job, result) => logger.log(`Job ${job.id} done: ${JSON.stringify(result)}`));
  worker.on('failed', (job, err) => logger.warn(`Job ${job?.id} attempt failed: ${err.message}`));
  logger.log(`Listening on queue '${VIDEO_PROCESSING_QUEUE}' (concurrency ${concurrency})`);
  // Hourly: delete HLS versions replaced by a re-process (after a grace period).
  app.get(HlsCleanupService).startSchedule();

  const shutdown = async () => {
    logger.log('Shutting down…');
    await worker.close();
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Media worker failed to start:', err);
  process.exit(1);
});
