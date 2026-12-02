import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Coupon } from '../schemas/coupon.schema.js';
import { CouponsService } from './coupons.service.js';

describe('CouponsService Unit Tests', () => {
  let service: CouponsService;
  let mockCouponModel: any;

  const couponId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockCouponModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({ _id: couponId, ...data });
    }
    MockCouponModel.findOne = vi.fn();
    MockCouponModel.findById = vi.fn();
    MockCouponModel.find = vi.fn();
    MockCouponModel.countDocuments = vi.fn();
    MockCouponModel.deleteOne = vi.fn();

    mockCouponModel = MockCouponModel;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CouponsService,
        { provide: getModelToken(Coupon.name), useValue: mockCouponModel },
      ],
    }).compile();

    service = module.get<CouponsService>(CouponsService);
  });

  it('throws ConflictException when creating a duplicate coupon code', async () => {
    mockCouponModel.findOne.mockResolvedValue({ _id: couponId, code: 'SAVE20' });

    await expect(
      service.create({ code: 'save20', discountPercent: 20 }),
    ).rejects.toThrow(ConflictException);
  });

  it('validates an active coupon and returns discountPercent', async () => {
    mockCouponModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          code: 'LAUNCH50',
          discountPercent: 50,
          isActive: true,
          usedCount: 2,
          maxUses: 10,
        }),
      }),
    });

    const res = await service.validate(' launch50 ');
    expect(res.valid).toBe(true);
    expect(res.code).toBe('LAUNCH50');
    expect(res.discountPercent).toBe(50);
  });

  it('throws BadRequestException when coupon has reached maxUses', async () => {
    mockCouponModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          code: 'MAXED',
          discountPercent: 30,
          isActive: true,
          usedCount: 5,
          maxUses: 5,
        }),
      }),
    });

    await expect(service.validate('MAXED')).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when coupon is inactive or missing', async () => {
    mockCouponModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          code: 'OFF',
          discountPercent: 10,
          isActive: false,
        }),
      }),
    });

    await expect(service.validate('OFF')).rejects.toThrow(NotFoundException);
  });

  it('rejects course-scoped coupon for a different courseId', async () => {
    mockCouponModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          code: 'FLUTTER10',
          discountPercent: 10,
          isActive: true,
          usedCount: 0,
          courseId: new mongoose.Types.ObjectId(courseId),
        }),
      }),
    });

    await expect(
      service.validate('FLUTTER10', new mongoose.Types.ObjectId().toString()),
    ).rejects.toThrow(BadRequestException);
  });

  it('increments usedCount on applyAndIncrement', async () => {
    mockCouponModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          code: 'SAVE25',
          discountPercent: 25,
          isActive: true,
          usedCount: 0,
        }),
      }),
    });
    mockCouponModel.updateOne = vi.fn().mockResolvedValue({ modifiedCount: 1 });

    const res = await service.applyAndIncrement('save25', courseId);
    expect(res.discountPercent).toBe(25);
    expect(mockCouponModel.updateOne).toHaveBeenCalledWith(
      { code: 'SAVE25' },
      { $inc: { usedCount: 1 } },
    );
  });
});
