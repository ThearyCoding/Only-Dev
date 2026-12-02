import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DevicesModule } from '../devices/devices.module.js';
import { EnrollmentsModule } from '../enrollments/enrollments.module.js';
import { UsersModule } from '../users/users.module.js';
import { NotificationsCenterController } from './controller/notifications-center.controller.js';
import {
  NotificationLog,
  NotificationLogSchema,
} from './schemas/notification-log.schema.js';
import { NotificationsCenterService } from './service/notifications-center.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: NotificationLog.name, schema: NotificationLogSchema },
    ]),
    DevicesModule,
    UsersModule,
    EnrollmentsModule,
  ],
  controllers: [NotificationsCenterController],
  providers: [NotificationsCenterService],
})
export class NotificationsCenterModule {}
