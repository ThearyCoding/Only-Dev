import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Bundle } from '../schemas/bundle.schema.js';
import { BundlesService } from './bundles.service.js';

describe('BundlesService Unit Tests', () => {
  let service: BundlesService;
  let mockBundleModel: any;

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

    mockBundleModel = MockBundleModel;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BundlesService,
        { provide: getModelToken(Bundle.name), useValue: mockBundleModel },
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
});
