import {
  Injectable,
  NotFoundException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { Enrollment, EnrollmentDocument } from '../schemas/enrollment.schema.js';
import { UserCourseProgress, UserCourseProgressDocument } from '../schemas/progress.schema.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { CreateEnrollmentDto, UpdateProgressDto } from '../dto/enrollment.dto.js';
import { RedisService } from '../../../common/redis/redis.service.js';
import { NotificationsService } from '../../../common/notifications/notifications.service.js';
import { DevicesService } from '../../devices/service/devices.service.js';
import { CouponsService } from '../../coupons/service/coupons.service.js';
import { GamificationService } from '../../gamification/service/gamification.service.js';
import { Bundle, BundleDocument } from '../../bundles/schemas/bundle.schema.js';

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectModel(Enrollment.name) private enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(UserCourseProgress.name)
    private progressModel: Model<UserCourseProgressDocument>,
    @InjectModel(Course.name) private courseModel: Model<CourseDocument>,
    private readonly redisService: RedisService,
    private readonly notificationsService: NotificationsService,
    private readonly devicesService: DevicesService,
    @Optional() private readonly auditService?: AuditService,
    @Optional() private readonly couponsService?: CouponsService,
    @Optional() private readonly gamificationService?: GamificationService,
    @Optional()
    @InjectModel(Bundle.name)
    private readonly bundleModel?: Model<BundleDocument>,
  ) {}

  async enroll(userId: string, dto: CreateEnrollmentDto): Promise<EnrollmentDocument> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const courseObjId = new mongoose.Types.ObjectId(dto.courseId);

    const course = await this.courseModel.findById(courseObjId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const existing = await this.enrollmentModel.findOne({
      userId: userObjId,
      courseId: courseObjId,
      status: 'active',
    });

    if (existing) {
      return existing;
    }

    let finalAmount = dto.pricePaid?.amount ?? course.price;
    if (dto.couponCode && dto.couponCode.trim().length > 0 && this.couponsService) {
      const applied = await this.couponsService.applyAndIncrement(
        dto.couponCode,
        dto.courseId,
      );
      finalAmount = Number(
        (finalAmount * (1 - applied.discountPercent / 100)).toFixed(2),
      );
    }

    // Create Enrollment record
    const enrollment = new this.enrollmentModel({
      userId: userObjId,
      courseId: courseObjId,
      enrollmentType: dto.enrollmentType || (finalAmount === 0 ? 'free' : 'paid'),
      status: 'active',
      pricePaid: dto.pricePaid
        ? { ...dto.pricePaid, amount: finalAmount }
        : {
            amount: finalAmount,
            currency: course.currency,
            paymentMethod: finalAmount === 0 ? 'free_promo' : 'manual',
          },
      enrolledAt: new Date(),
    });

    const saved = await enrollment.save();

    // Initialize User Progress record if not exists
    await this.progressModel.findOneAndUpdate(
      { userId: userObjId, courseId: courseObjId },
      {
        $setOnInsert: {
          userId: userObjId,
          courseId: courseObjId,
          completedLessonIds: [],
          lastPlaybackPositions: [],
          percentComplete: 0,
          isCompleted: false,
        },
      },
      { upsert: true, new: true },
    );

    // Increment enrollment count on course
    await this.courseModel.findByIdAndUpdate(courseObjId, {
      $inc: { enrollmentCounts: 1 },
    });

    // Invalidate caches
    await this.redisService.del(`user:${userId}:enrolled_courses`);
    await this.redisService.delByPattern('catalog:courses:*');

    // Non-blocking multi-device push notification
    void this.sendEnrollmentNotification(userId, course);

    return saved;
  }

  private async sendEnrollmentNotification(
    userId: string,
    course: CourseDocument,
  ): Promise<void> {
    try {
      const tokens = await this.devicesService.getActiveTokensForUser(userId);
      if (tokens.length === 0) return;

      const result = await this.notificationsService.sendPushToTokens({
        tokens,
        title: 'Enrolled Successfully!',
        body: `You are now enrolled in ${course.title}. Start learning!`,
        data: {
          courseId: course._id.toString(),
          categoryId: course.category ?? '',
          title: course.title,
        },
      });

      if (result.invalidTokens.length > 0) {
        await this.devicesService.deactivateTokens(result.invalidTokens);
      }
    } catch {
      // Never fail enrollment when push notification delivery fails.
    }
  }

  async isEnrolled(userId: string, courseId: string): Promise<{ isEnrolled: boolean; isRegistered: boolean; enrollmentId?: string }> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const courseObjId = new mongoose.Types.ObjectId(courseId);

    const enrollment = await this.enrollmentModel.findOne({
      userId: userObjId,
      courseId: courseObjId,
      status: 'active',
    });

    const registered = !!enrollment;
    return {
      isEnrolled: registered,
      isRegistered: registered,
      enrollmentId: enrollment ? enrollment._id.toString() : undefined,
    };
  }

  async getUserEnrolledCourses(userId: string): Promise<any[]> {
    const userObjId = new mongoose.Types.ObjectId(userId);

    const enrollments = await this.enrollmentModel
      .find({ userId: userObjId, status: 'active' })
      .populate({
        path: 'courseId',
        populate: {
          path: 'instructorId',
          select: 'fullName avatarUrl headline',
        },
      })
      .sort({ enrolledAt: -1 })
      .lean()
      .exec();

    // Attach student progress to each enrolled course
    const results = await Promise.all(
      enrollments.map(async (enr) => {
        const course = enr.courseId as any;
        if (!course) return null;

        const progress = await this.progressModel
          .findOne({ userId: userObjId, courseId: course._id })
          .lean()
          .exec();

        return {
          enrollmentId: enr._id,
          enrolledAt: enr.enrolledAt,
          enrollmentType: enr.enrollmentType,
          course,
          progress: progress || {
            percentComplete: 0,
            completedLessonIds: [],
            isCompleted: false,
            lastAccessedLessonId: null,
          },
        };
      }),
    );

    return results.filter(Boolean);
  }

  async getProgress(userId: string, courseId: string): Promise<UserCourseProgressDocument> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const courseObjId = new mongoose.Types.ObjectId(courseId);

    let progress = await this.progressModel.findOne({ userId: userObjId, courseId: courseObjId });
    if (!progress) {
      progress = await this.progressModel.create({
        userId: userObjId,
        courseId: courseObjId,
        completedLessonIds: [],
        lastPlaybackPositions: [],
        percentComplete: 0,
        isCompleted: false,
      });
    }

    return progress;
  }

  async updateProgress(
    userId: string,
    courseId: string,
    dto: UpdateProgressDto,
  ): Promise<UserCourseProgressDocument> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const courseObjId = new mongoose.Types.ObjectId(courseId);
    const lessonObjId = new mongoose.Types.ObjectId(dto.lessonId);

    const [course, progress] = await Promise.all([
      this.courseModel.findById(courseObjId),
      this.getProgress(userId, courseId),
    ]);

    if (!course) throw new NotFoundException('Course not found');

    progress.lastAccessedLessonId = lessonObjId;

    // 1. Update playback position
    if (dto.positionSeconds !== undefined) {
      const existingPosIndex = progress.lastPlaybackPositions.findIndex(
        (p) => p.lessonId.toString() === dto.lessonId,
      );

      if (existingPosIndex >= 0) {
        progress.lastPlaybackPositions[existingPosIndex].positionSeconds = dto.positionSeconds;
        progress.lastPlaybackPositions[existingPosIndex].updatedAt = new Date();
      } else {
        progress.lastPlaybackPositions.push({
          lessonId: lessonObjId,
          positionSeconds: dto.positionSeconds,
          updatedAt: new Date(),
        });
      }
    }

    // 2. Mark lesson completed if requested
    if (dto.markCompleted) {
      const alreadyCompleted = progress.completedLessonIds.some(
        (id) => id.toString() === dto.lessonId,
      );
      if (!alreadyCompleted) {
        progress.completedLessonIds.push(lessonObjId);
        await this.gamificationService?.recordLessonCompleted(userId);
      }
    }

    // 3. Recalculate percentComplete
    const totalLessons = course.totalLessons || 1;
    const completedCount = progress.completedLessonIds.length;
    const percent = Math.min(100, Math.round((completedCount / totalLessons) * 100));

    progress.percentComplete = percent;
    if (percent >= 100 && !progress.isCompleted) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
    }

    const savedProgress = await progress.save();

    if (savedProgress.isCompleted && this.bundleModel && this.gamificationService) {
      const bundles = await this.bundleModel
        .find({ isPublished: true, courseIds: courseObjId })
        .lean()
        .exec();
      for (const bundle of bundles) {
        const ids = bundle.courseIds ?? [];
        if (ids.length === 0) continue;
        const completedInBundle = await this.progressModel.countDocuments({
          userId: userObjId,
          courseId: { $in: ids },
          isCompleted: true,
        });
        if (completedInBundle >= ids.length) {
          await this.gamificationService.unlockBadge(
            userId,
            'learning_path_completed',
          );
          break;
        }
      }
    }

    return savedProgress;
  }

  async findAllForAdmin(query: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ enrollments: any[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const filter: any = {};

    if (query.status) {
      filter.status = query.status;
    }

    const [enrollments, total] = await Promise.all([
      this.enrollmentModel
        .find(filter)
        .populate('userId', 'fullName email avatarUrl')
        .populate('courseId', 'title price currency status')
        .sort({ enrolledAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.enrollmentModel.countDocuments(filter),
    ]);

    return {
      enrollments,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async grantAccess(userId: string, courseId: string): Promise<EnrollmentDocument> {
    const enrollment = await this.enroll(userId, {
      courseId,
      enrollmentType: 'admin_grant',
      pricePaid: {
        amount: 0,
        currency: 'USD',
        paymentMethod: 'admin_grant',
      },
    });
    await this.auditService?.log({
      action: 'enrollment.granted',
      resourceType: 'enrollment',
      resourceId: enrollment._id?.toString(),
      summary: `Granted course ${courseId} access to user ${userId}`,
      metadata: { userId, courseId },
    });
    return enrollment;
  }

  async revokeAccess(enrollmentId: string): Promise<EnrollmentDocument> {
    const enrollment = await this.enrollmentModel.findById(enrollmentId);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    if (enrollment.status !== 'revoked') {
      const wasActive = enrollment.status === 'active';
      enrollment.status = 'revoked';
      await enrollment.save();

      if (wasActive) {
        await this.courseModel.findByIdAndUpdate(enrollment.courseId, {
          $inc: { enrollmentCounts: -1 },
        });
      }

      await this.redisService.del(`user:${enrollment.userId.toString()}:enrolled_courses`);
      await this.redisService.delByPattern('catalog:courses:*');
      await this.auditService?.log({
        action: 'enrollment.revoked',
        resourceType: 'enrollment',
        resourceId: enrollment._id?.toString(),
        summary: `Revoked enrollment ${enrollmentId}`,
      });
    }

    return enrollment;
  }
}

