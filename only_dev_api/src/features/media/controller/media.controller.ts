import { Controller, Get, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { LessonIdParamDto } from '../dto/lesson-id-param.dto.js';
import { EnqueueResult, VideoQueueService } from '../service/video-queue.service.js';
import { LessonVideoRepository } from '../service/lesson-video.repository.js';

@Controller('lessons')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class MediaController {
  constructor(
    private readonly queue: VideoQueueService,
    private readonly lessons: LessonVideoRepository,
  ) {}

  /**
   * POST /api/v1/lessons/:id/video/process — (re)convert the lesson's upload
   * to HLS. New lessons with a video are queued automatically; call this after
   * replacing the upload or to retry a 'failed' lesson.
   */
  @Post(':id/video/process')
  @RequirePermissions('courses:update_own')
  async process(@Param() params: LessonIdParamDto): Promise<EnqueueResult> {
    return this.queue.enqueue(params.id);
  }

  /** GET /api/v1/lessons/:id/video/status — for an upload UI ("Processing…"). */
  @Get(':id/video/status')
  @RequirePermissions('courses:update_own')
  async status(@Param() params: LessonIdParamDto) {
    const lesson = await this.lessons.find(params.id);
    if (!lesson) throw new NotFoundException('Lesson not found');
    const v = lesson.video;
    return {
      lectureId: lesson.lectureId,
      status: v.status ?? (v.hlsUrl ? 'ready' : v.rawUrl ? 'ready' : 'uploaded'),
      hlsUrl: v.hlsUrl ?? null,
      thumbnailUrl: v.thumbnailUrl ?? null,
      durationSeconds: v.durationSeconds ?? 0,
      processedAt: v.processedAt ?? null,
      errorMessage: v.errorMessage ?? null,
    };
  }
}
