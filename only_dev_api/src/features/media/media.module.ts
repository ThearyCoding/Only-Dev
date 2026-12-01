import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { MediaController } from './controller/media.controller.js';
import { FfmpegRunner } from './service/ffmpeg-runner.service.js';
import { HlsCleanupService } from './service/hls-cleanup.service.js';
import { LessonVideoRepository } from './service/lesson-video.repository.js';
import { VideoProcessorService } from './service/video-processor.service.js';
import { VideoQueueService } from './service/video-queue.service.js';

/** Phase 5 (docs/video_fast_start_plan.md): automatic HLS processing. */
@Module({
  imports: [CoursesModule, StorageModule],
  controllers: [MediaController],
  providers: [FfmpegRunner, LessonVideoRepository, VideoProcessorService, VideoQueueService, HlsCleanupService],
  exports: [VideoQueueService, VideoProcessorService, LessonVideoRepository, HlsCleanupService],
})
export class MediaModule {}
