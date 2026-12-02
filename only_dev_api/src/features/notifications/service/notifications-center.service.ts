import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { NotificationsService } from '../../../common/notifications/notifications.service.js';
import { DevicesService } from '../../devices/service/devices.service.js';
import { Enrollment, EnrollmentDocument } from '../../enrollments/schemas/enrollment.schema.js';
import { User, UserDocument } from '../../users/schemas/user.schema.js';
import { SendNotificationDto } from '../dto/notification.dto.js';
import {
  NotificationLog,
  NotificationLogDocument,
} from '../schemas/notification-log.schema.js';

@Injectable()
export class NotificationsCenterService {
  constructor(
    @InjectModel(NotificationLog.name)
    private readonly logModel: Model<NotificationLogDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<EnrollmentDocument>,
    private readonly devicesService: DevicesService,
    private readonly pushService: NotificationsService,
  ) {}

  private async resolveTargetTokens(
    targetType: string,
    targetValue?: string,
  ): Promise<string[]> {
    if (targetType === 'user' && targetValue) {
      return this.devicesService.getActiveTokensForUser(targetValue);
    }

    if (targetType === 'role' && targetValue) {
      const users = await this.userModel
        .find({ role: targetValue.toUpperCase(), isActive: true })
        .select('_id')
        .lean()
        .exec();
      return this.devicesService.getActiveTokensForUsers(
        users.map((u) => u._id.toString()),
      );
    }

    if (targetType === 'course' && targetValue && mongoose.isValidObjectId(targetValue)) {
      const enrollments = await this.enrollmentModel
        .find({
          courseId: new mongoose.Types.ObjectId(targetValue),
          status: 'active',
        })
        .select('userId')
        .lean()
        .exec();
      return this.devicesService.getActiveTokensForUsers(
        enrollments.map((e) => e.userId.toString()),
      );
    }

    return this.devicesService.getAllActiveTokens();
  }

  async sendNotification(
    dto: SendNotificationDto,
    adminUserId: string,
  ): Promise<NotificationLogDocument> {
    const targetType = dto.targetType ?? 'all';
    const tokens = await this.resolveTargetTokens(targetType, dto.targetValue);

    const result = await this.pushService.sendPushToTokens({
      tokens,
      title: dto.title,
      body: dto.body,
      data: {
        type: 'announcement',
        targetType,
        ...(dto.targetValue ? { targetValue: dto.targetValue } : {}),
      },
    });

    if (result.invalidTokens.length > 0) {
      await this.devicesService.deactivateTokens(result.invalidTokens);
    }

    const log = new this.logModel({
      title: dto.title,
      body: dto.body,
      targetType,
      targetValue: dto.targetValue ?? '',
      sentBy: new mongoose.Types.ObjectId(adminUserId),
      tokensCount: tokens.length,
      successCount: result.successCount,
    });

    return log.save();
  }

  async listLogs(query: { page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));

    const [logs, total] = await Promise.all([
      this.logModel
        .find()
        .populate('sentBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.logModel.countDocuments(),
    ]);

    return {
      logs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
