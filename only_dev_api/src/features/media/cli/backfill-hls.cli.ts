// Queue HLS processing for existing video lessons.
//
//   npm run videos:backfill-hls             # lessons without hlsUrl
//   npm run videos:backfill-hls -- --force  # every video lesson
//   npm run videos:backfill-hls -- --only <lessonId>,<lessonId>
//
// With the inline driver (local dev) this waits until all jobs finished;
// with BullMQ it only enqueues and the media worker does the work.
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../../app.module.js';
import { LessonVideoRepository } from '../service/lesson-video.repository.js';
import { VideoQueueService } from '../service/video-queue.service.js';

async function bootstrap() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const onlyIdx = args.indexOf('--only');
  const only = onlyIdx >= 0 ? (args[onlyIdx + 1] ?? '').split(',').filter(Boolean) : null;

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'error', 'warn'] });
  const lessons = app.get(LessonVideoRepository);
  const queue = app.get(VideoQueueService);

  const ids = only ?? (await lessons.findVideoLessonIds(!force));
  console.log(`Enqueuing ${ids.length} lesson(s) (driver: ${queue.driver})`);
  for (const id of ids) {
    try {
      const r = await queue.enqueue(id);
      console.log(`  ✓ ${id} ${r.status}`);
    } catch (e: any) {
      console.log(`  ✖ ${id} ${e.message}`);
    }
  }
  if (queue.driver === 'inline') {
    console.log('Processing inline…');
    await queue.drain();
    for (const id of ids) {
      const l = await lessons.find(id);
      console.log(`  ${id}: ${l?.video.status ?? 'unset'} ${l?.video.hlsUrl ?? l?.video.errorMessage ?? ''}`);
    }
  }
  await app.close();
  process.exit(0);
}

bootstrap().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
