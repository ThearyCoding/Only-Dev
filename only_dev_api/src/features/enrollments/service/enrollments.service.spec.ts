import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationsService } from '../../../common/notifications/notifications.service.js';
import { RedisService } from '../../../common/redis/redis.service.js';
import { CouponsService } from '../../coupons/service/coupons.service.js';
import { Course } from '../../courses/schemas/course.schema.js';
import { DevicesService } from '../../devices/service/devices.service.js';
import { GamificationService } from '../../gamification/service/gamification.service.js';
import { Bundle } from '../../bundles/schemas/bundle.schema.js';
import { Enrollment } from '../schemas/enrollment.schema.js';
import { UserCourseProgress } from '../schemas/progress.schema.js';
import { EnrollmentsService } from './enrollments.service.js';

describe('EnrollmentsService Coupon Integration Tests', () => {
  let service: EnrollmentsService;
  let mockEnrollmentModel: any;
  let mockProgressModel: any;
  let mockCourseModel: any;
  let mockCouponsService: any;
  let mockGamificationService: any;
  let mockBundleModel: any;

  const userId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();
  const enrollmentId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockEnrollmentModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({ _id: enrollmentId, ...data });
    }
    MockEnrollmentModel.findOne = vi.fn().mockResolvedValue(null);

    mockEnrollmentModel = MockEnrollmentModel;
    mockProgressModel = {
      findOneAndUpdate: vi.fn().mockResolvedValue({}),
      findOne: vi.fn(),
      countDocuments: vi.fn().mockResolvedValue(2),
    };
    mockCourseModel = {
      findById: vi.fn().mockResolvedValue({
        _id: courseId,
        title: 'Master Flutter',
        price: 100,
        currency: 'USD',
        totalLessons: 1,
      }),
      findByIdAndUpdate: vi.fn().mockResolvedValue({}),
    };
    mockCouponsService = {
      applyAndIncrement: vi.fn().mockResolvedValue({
        valid: true,
        code: 'LAUNCH25',
        discountPercent: 25,
      }),
    };
    mockGamificationService = {
      recordLessonCompleted: vi.fn().mockResolvedValue({}),
      unlockBadge: vi.fn().mockResolvedValue({}),
    };
    mockBundleModel = {
      find: vi.fn().mockReturnValue({
        lean: () => ({ exec: vi.fn().mockResolvedValue([]) }),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnrollmentsService,
        { provide: getModelToken(Enrollment.name), useValue: mockEnrollmentModel },
        { provide: getModelToken(UserCourseProgress.name), useValue: mockProgressModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
        { provide: getModelToken(Bundle.name), useValue: mockBundleModel },
        {
          provide: RedisService,
          useValue: { del: vi.fn(), delByPattern: vi.fn() },
        },
        {
          provide: NotificationsService,
          useValue: { sendToMultipleDevices: vi.fn() },
        },
        {
          provide: DevicesService,
          useValue: { getActiveTokensForUser: vi.fn().mockResolvedValue([]) },
        },
        { provide: CouponsService, useValue: mockCouponsService },
        { provide: GamificationService, useValue: mockGamificationService },
      ],
    }).compile();

    service = module.get<EnrollmentsService>(EnrollmentsService);
  });

  it('applies coupon discount and increments coupon usage on enroll', async () => {
    const result = await service.enroll(userId, {
      courseId,
      enrollmentType: 'paid',
      couponCode: 'launch25',
    });

    expect(mockCouponsService.applyAndIncrement).toHaveBeenCalledWith(
      'launch25',
      courseId,
    );
    expect(result.pricePaid.amount).toBe(75);
  });

  it('unlocks learning_path_completed badge when final course in bundle reaches 100%', async () => {
    const lessonId = new mongoose.Types.ObjectId().toString();
    const secondCourseId = new mongoose.Types.ObjectId();
    const progressDoc: any = {
      userId: new mongoose.Types.ObjectId(userId),
      courseId: new mongoose.Types.ObjectId(courseId),
      completedLessonIds: [],
      lastPlaybackPositions: [],
      percentComplete: 0,
      isCompleted: false,
      save: vi.fn().mockImplementation(async () => progressDoc),
    };
    mockProgressModel.findOne.mockResolvedValue(progressDoc);
    mockBundleModel.find.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue([
          {
            _id: new mongoose.Types.ObjectId(),
            courseIds: [new mongoose.Types.ObjectId(courseId), secondCourseId],
          },
        ]),
      }),
    });
    mockProgressModel.countDocuments.mockResolvedValue(2);

    const saved = await service.updateProgress(userId, courseId, {
      lessonId,
      markCompleted: true,
    });

    expect(saved.isCompleted).toBe(true);
    expect(mockGamificationService.unlockBadge).toHaveBeenCalledWith(
      userId,
      'learning_path_completed',
    );
  });
});
