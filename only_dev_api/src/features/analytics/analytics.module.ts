import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { EnrollmentsModule } from '../enrollments/enrollments.module.js';
import { UsersModule } from '../users/users.module.js';
import { AnalyticsController } from './controller/analytics.controller.js';
import { AnalyticsService } from './service/analytics.service.js';

@Module({
  imports: [UsersModule, CoursesModule, EnrollmentsModule],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
