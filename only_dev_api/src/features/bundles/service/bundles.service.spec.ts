import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CouponsService } from '../../coupons/service/coupons.service.js';
import { Bundle } from '../schemas/bundle.schema.js';
import { BundlesService } from './bundles.service.js';

describe('BundlesService Unit Tests', () => {
  let service: BundlesService;
  let mockBundleModel: any;
  let mockCouponsService: { applyAndIncrement: ReturnType<typeof vi.fn> };

  const courseId = new mongoose.Types.ObjectId().toString();
  const bundleId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockBundleModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({ _id: bundleId, ...data });
    }
    MockBundleModel.find = vi.fn();
    MockBundleModel.findById = vi.fn();
    MockBundleModel.countDocuments = vi.fn();
    MockBundleModel.deleteOne = vi.fn();
    MockBundleModel.updateOne = vi
      .fn()
      .mockReturnValue({ exec: vi.fn().mockResolvedValue({}) });

    mockBundleModel = MockBundleModel;
    mockCouponsService = {
      applyAndIncrement: vi
        .fn()
        .mockResolvedValue({ code: 'WELCOME20', discountPercent: 20 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BundlesService,
        { provide: getModelToken(Bundle.name), useValue: mockBundleModel },
        { provide: CouponsService, useValue: mockCouponsService },
      ],
    }).compile();

    service = module.get<BundlesService>(BundlesService);
  });

  it('creates a course bundle', async () => {
    const res = await service.create({
      title: 'Full-Stack Mobile Track',
      description: 'Flutter + NestJS',
      courseIds: [courseId],
      price: 79,
      discountPercent: 20,
    });

    expect(res.title).toBe('Full-Stack Mobile Track');
    expect(res.price).toBe(79);
  });

  it('throws NotFoundException when toggling publish on missing bundle', async () => {
    mockBundleModel.findById.mockResolvedValue(null);

    await expect(service.togglePublish(bundleId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws NotFoundException when enrolling in unpublished or missing bundle', async () => {
    mockBundleModel.findById.mockReturnValue({
      lean: () => ({ exec: vi.fn().mockResolvedValue({ _id: bundleId, isPublished: false }) }),
    });

    await expect(
      service.enrollBundle(bundleId, new mongoose.Types.ObjectId().toString()),
    ).rejects.toThrow(NotFoundException);
  });

  it('enrolls user into every course in a published bundle', async () => {
    const secondCourseId = new mongoose.Types.ObjectId().toString();
    mockBundleModel.findById.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          _id: bundleId,
          title: 'Full-Stack Mobile Track',
          price: 79,
          isPublished: true,
          courseIds: [courseId, secondCourseId],
        }),
      }),
    });

    const result = await service.enrollBundle(
      bundleId,
      new mongoose.Types.ObjectId().toString(),
    );
    expect(result.enrolledCount).toBe(2);
    expect(result.enrolledCourseIds).toEqual([courseId, secondCourseId]);
  });

  it('updates an existing bundle', async () => {
    const saveMock = vi.fn().mockResolvedValue({
      _id: bundleId,
      title: 'Updated Track',
      description: 'Updated description',
      price: 59,
      discountPercent: 15,
    });
    mockBundleModel.findById.mockResolvedValue({
      _id: bundleId,
      title: 'Old Track',
      description: 'Old description',
      price: 79,
      discountPercent: 20,
      save: saveMock,
    });

    const updated = await service.update(bundleId, {
      title: 'Updated Track',
      price: 59,
    });
    expect(updated.title).toBe('Updated Track');
    expect(updated.price).toBe(59);
  });

  it('applies coupon discount and increments enrolledCount on bundle enrollment', async () => {
    mockBundleModel.findById.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          _id: bundleId,
          title: 'Pro Bundle',
          price: 100,
          isPublished: true,
          courseIds: [courseId],
        }),
      }),
    });

    const result = await service.enrollBundle(
      bundleId,
      new mongoose.Types.ObjectId().toString(),
      'WELCOME20',
    );

    expect(mockCouponsService.applyAndIncrement).toHaveBeenCalledWith(
      'WELCOME20',
      courseId,
    );
    expect(result.discountApplied).toBe(20);
    expect(result.finalAmount).toBe(80);
    expect(mockBundleModel.updateOne).toHaveBeenCalledWith(
      { _id: bundleId },
      { $inc: { enrolledCount: 1 } },
    );
  });
});
