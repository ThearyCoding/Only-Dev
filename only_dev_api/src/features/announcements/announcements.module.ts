import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from '../courses/courses.module.js';
import { AnnouncementsController } from './controller/announcements.controller.js';
import { Announcement, AnnouncementSchema } from './schemas/announcement.schema.js';
import { AnnouncementsService } from './service/announcements.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Announcement.name, schema: AnnouncementSchema },
    ]),
    CoursesModule,
  ],
  controllers: [AnnouncementsController],
  providers: [AnnouncementsService],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule {}
