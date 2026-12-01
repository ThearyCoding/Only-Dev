import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { FeedController } from './controller/feed.controller.js';
import { FeedService } from './service/feed.service.js';

@Module({
  imports: [CoursesModule],
  controllers: [FeedController],
  providers: [FeedService],
  exports: [FeedService],
})
export class FeedModule {}
