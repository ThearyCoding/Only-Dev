import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Bundle } from '../../bundles/schemas/bundle.schema.js';
import { BundlesService } from '../../bundles/service/bundles.service.js';
import { CouponsService } from '../../coupons/service/coupons.service.js';
import { Course } from '../../courses/schemas/course.schema.js';
import { EnrollmentsService } from '../../enrollments/service/enrollments.service.js';
import { PaymentsService } from './payments.service.js';

describe('PaymentsService Unit Tests', () => {
  let service: PaymentsService;
  let mockCourseModel: any;
  let mockBundleModel: any;
  let mockBundlesService: any;
  let mockEnrollmentsService: any;
  let mockCouponsService: any;
  let configValues: Record<string, string | undefined>;

  const userId = new mongoose.Types.ObjectId().toString();
  const bundleId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    configValues = { NODE_ENV: 'development' };
    mockCourseModel = {
      findById: vi.fn().mockReturnValue({
        lean: () => ({
          exec: vi.fn().mockResolvedValue({
            _id: courseId,
            title: 'Master Flutter',
            price: 50,
          }),
        }),
      }),
    };
    mockBundleModel = {
      findById: vi.fn().mockReturnValue({
        lean: () => ({
          exec: vi.fn().mockResolvedValue({
            _id: bundleId,
            title: 'Full-Stack Mobile Track',
            price: 100,
            isPublished: true,
            courseIds: [courseId],
          }),
        }),
      }),
    };
    mockBundlesService = { enrollBundle: vi.fn().mockResolvedValue({}) };
    mockEnrollmentsService = { enroll: vi.fn().mockResolvedValue({}) };
    mockCouponsService = {
      validate: vi.fn().mockResolvedValue({
        valid: true,
        code: 'WELCOME20',
        discountPercent: 20,
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, def?: string) => configValues[key] ?? def,
          },
        },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
        { provide: getModelToken(Bundle.name), useValue: mockBundleModel },
        { provide: BundlesService, useValue: mockBundlesService },
        { provide: EnrollmentsService, useValue: mockEnrollmentsService },
        { provide: CouponsService, useValue: mockCouponsService },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('creates a test_stub payment intent with coupon discount in dev', async () => {
    const res = await service.createPaymentIntent(userId, {
      targetType: 'bundle',
      targetId: bundleId,
      couponCode: 'WELCOME20',
    });

    expect(res.mode).toBe('test_stub');
    expect(res.amountCents).toBe(8000);
    expect(res.discountPercent).toBe(20);
    expect(res.clientSecret).toContain('_secret_dev');
  });

  it('verifies valid Stripe webhook signature and fulfills bundle enrollment', async () => {
    const secret = 'whsec_test_secret';
    configValues.STRIPE_WEBHOOK_SECRET = secret;

    const event = {
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_123',
          amount_received: 8000,
          currency: 'usd',
          metadata: {
            user_id: userId,
            target_type: 'bundle',
            target_id: bundleId,
            coupon_code: 'WELCOME20',
          },
        },
      },
    };
    const raw = JSON.stringify(event);
    const ts = '1700000000';
    const sig = crypto
      .createHmac('sha256', secret)
      .update(`${ts}.${raw}`)
      .digest('hex');

    const res = await service.handleWebhook(event, raw, `t=${ts},v1=${sig}`);
    expect(res.received).toBe(true);
    expect(mockBundlesService.enrollBundle).toHaveBeenCalledWith(
      bundleId,
      userId,
      'WELCOME20',
    );
  });

  it('rejects invalid Stripe webhook signature when secret is set', async () => {
    configValues.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';

    await expect(
      service.handleWebhook({ type: 'payment_intent.succeeded' }, '{}', 't=1,v1=bad'),
    ).rejects.toThrow(UnauthorizedException);
  });
});
