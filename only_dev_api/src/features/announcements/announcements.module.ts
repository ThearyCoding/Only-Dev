import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from '../courses/courses.module.js';
import { DevicesModule } from '../devices/devices.module.js';
import { Enrollment, EnrollmentSchema } from '../enrollments/schemas/enrollment.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { AnnouncementsController } from './controller/announcements.controller.js';
import { Announcement, AnnouncementSchema } from './schemas/announcement.schema.js';
import { AnnouncementsService } from './service/announcements.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Announcement.name, schema: AnnouncementSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: User.name, schema: UserSchema },
    ]),
    CoursesModule,
    DevicesModule,
  ],
  controllers: [AnnouncementsController],
  providers: [AnnouncementsService],
  exports: [AnnouncementsService],
})
export class AnnouncementsModule {}
