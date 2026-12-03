import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../courses/schemas/course.schema.js';
import { Enrollment } from '../../enrollments/schemas/enrollment.schema.js';
import { Payout } from '../schemas/payout.schema.js';
import { PayoutsService } from './payouts.service.js';

describe('PayoutsService CSV Export Unit Tests', () => {
  let service: PayoutsService;
  let mockPayoutModel: any;

  const userId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    mockPayoutModel = {
      find: vi.fn(),
      countDocuments: vi.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayoutsService,
        { provide: getModelToken(Payout.name), useValue: mockPayoutModel },
        { provide: getModelToken(Course.name), useValue: {} },
        { provide: getModelToken(Enrollment.name), useValue: {} },
      ],
    }).compile();

    service = module.get<PayoutsService>(PayoutsService);
  });

  it('exports payouts as RFC-4180 CSV with escaped fields', async () => {
    mockPayoutModel.find.mockReturnValue({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: () => ({
                exec: vi.fn().mockResolvedValue([
                  {
                    createdAt: '2026-12-03T00:00:00.000Z',
                    instructorId: {
                      fullName: 'Angela, Yu',
                      email: 'angela@onlydev.com',
                    },
                    amountUsd: 120.5,
                    paymentMethod: 'bank_transfer',
                    status: 'paid',
                    notes: 'Batch "Dec"',
                  },
                ]),
              }),
            }),
          }),
        }),
      }),
    });

    const csv = await service.exportCsv({ status: 'paid' }, userId, 'ADMIN');

    expect(csv).toContain('Date,Instructor,Email,Amount USD,Method,Status,Notes');
    expect(csv).toContain('"Angela, Yu"');
    expect(csv).toContain('120.50');
    expect(csv).toContain('"Batch ""Dec"""');
  });
});
