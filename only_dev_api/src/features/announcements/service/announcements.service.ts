import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { NotificationsService } from '../../../common/notifications/notifications.service.js';
import { AuditService } from '../../audit/service/audit.service.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { DevicesService } from '../../devices/service/devices.service.js';
import { Enrollment, EnrollmentDocument } from '../../enrollments/schemas/enrollment.schema.js';
import { User, UserDocument } from '../../users/schemas/user.schema.js';
import { CreateAnnouncementDto } from '../dto/announcement.dto.js';
import { Announcement, AnnouncementDocument } from '../schemas/announcement.schema.js';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectModel(Announcement.name)
    private readonly announcementModel: Model<AnnouncementDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @Optional() private readonly auditService?: AuditService,
    @Optional()
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel?: Model<EnrollmentDocument>,
    @Optional() private readonly devicesService?: DevicesService,
    @Optional() private readonly notificationsService?: NotificationsService,
    @Optional()
    @InjectModel(User.name)
    private readonly userModel?: Model<UserDocument>,
  ) {}

  async listByCourse(courseId: string) {
    return this.announcementModel
      .find({ courseId: new mongoose.Types.ObjectId(courseId) })
      .populate('authorId', 'fullName avatarUrl role')
      .sort({ isPinned: -1, createdAt: -1 })
      .lean()
      .exec();
  }

  async listForAdmin(query: { page?: number; limit?: number; courseId?: string }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const filter: Record<string, unknown> = {};
    if (query.courseId) {
      filter.courseId = new mongoose.Types.ObjectId(query.courseId);
    }

    const [announcements, total] = await Promise.all([
      this.announcementModel
        .find(filter)
        .populate('courseId', 'title')
        .populate('authorId', 'fullName email')
        .sort({ isPinned: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.announcementModel.countDocuments(filter),
    ]);

    return {
      announcements,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(authorId: string, dto: CreateAnnouncementDto) {
    const course = await this.courseModel.findById(dto.courseId);
    if (!course) throw new NotFoundException('Course not found');

    const doc = new this.announcementModel({
      courseId: new mongoose.Types.ObjectId(dto.courseId),
      authorId: new mongoose.Types.ObjectId(authorId),
      title: dto.title.trim(),
      body: dto.body.trim(),
      isPinned: dto.isPinned ?? false,
    });

    const saved = await doc.save();
    await this.auditService?.log({
      actorId: authorId,
      action: 'announcement.created',
      resourceType: 'announcement',
      resourceId: saved._id?.toString(),
      summary: `Posted announcement "${saved.title}" for course ${course.title}`,
    });

    if (dto.notifyStudents && this.enrollmentModel && this.devicesService && this.notificationsService) {
      try {
        const enrollments = await this.enrollmentModel
          .find({
            courseId: new mongoose.Types.ObjectId(dto.courseId),
            status: 'active',
          })
          .select('userId')
          .lean()
          .exec();
        let userIds = enrollments.map((e) => e.userId.toString());
        if (userIds.length > 0 && this.userModel) {
          const optedOutUsers = await this.userModel
            .find({
              _id: { $in: userIds.map((id) => new mongoose.Types.ObjectId(id)) },
              'notificationPreferences.announcements': false,
            })
            .select('_id')
            .lean()
            .exec();
          const optedOutSet = new Set(optedOutUsers.map((u) => u._id.toString()));
          userIds = userIds.filter((id) => !optedOutSet.has(id));
        }
        if (userIds.length > 0) {
          const tokens = await this.devicesService.getActiveTokensForUsers(userIds);
          if (tokens.length > 0) {
            await this.notificationsService.sendPushToTokens({
              tokens,
              title: `${course.title}: ${saved.title}`,
              body: saved.body.slice(0, 140),
              data: {
                type: 'course_announcement',
                courseId: dto.courseId,
              },
            });
          }
        }
      } catch {
        // Non-blocking push fan-out
      }
    }

    return saved;
  }

  async remove(id: string, actorId?: string) {
    const existing = await this.announcementModel.findById(id);
    if (!existing) throw new NotFoundException('Announcement not found');

    await this.announcementModel.deleteOne({ _id: existing._id });
    await this.auditService?.log({
      actorId,
      action: 'announcement.deleted',
      resourceType: 'announcement',
      resourceId: id,
      summary: `Deleted announcement "${existing.title}"`,
    });
    return { deleted: true };
  }
}
