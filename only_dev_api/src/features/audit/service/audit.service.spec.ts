import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditLog } from '../schemas/audit-log.schema.js';
import { AuditService } from './audit.service.js';

describe('AuditService Unit Tests', () => {
  let service: AuditService;
  let mockAuditModel: any;
  let saveMock: ReturnType<typeof vi.fn>;

  const actorId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    saveMock = vi.fn().mockResolvedValue({ _id: 'log-1' });
    function MockAuditModel(data: any) {
      Object.assign(this, data);
      this.save = saveMock;
    }
    MockAuditModel.find = vi.fn();
    MockAuditModel.countDocuments = vi.fn().mockResolvedValue(1);
    mockAuditModel = MockAuditModel;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: getModelToken(AuditLog.name), useValue: mockAuditModel },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
  });

  it('records an audit log entry without throwing', async () => {
    await service.log({
      actorId,
      action: 'certificate.revoked',
      resourceType: 'certificate',
      resourceId: 'cert-123',
      summary: 'Revoked certificate OD-2026-1234',
    });

    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('swallows persistence errors in log() so primary mutations do not fail', async () => {
    saveMock.mockRejectedValueOnce(new Error('DB write error'));

    await expect(
      service.log({
        action: 'discussion.deleted',
        resourceType: 'discussion',
        summary: 'Deleted discussion',
      }),
    ).resolves.toBeUndefined();
  });

  it('lists paginated audit logs with filters', async () => {
    const execMock = vi.fn().mockResolvedValue([{ _id: 'log-1', action: 'certificate.issued' }]);
    mockAuditModel.find.mockReturnValue({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: () => ({ exec: execMock }),
            }),
          }),
        }),
      }),
    });

    const result = await service.listForAdmin({
      page: 1,
      limit: 10,
      resourceType: 'certificate',
    });

    expect(mockAuditModel.find).toHaveBeenCalledWith({ resourceType: 'certificate' });
    expect(result.total).toBe(1);
    expect(result.logs).toHaveLength(1);
  });
});
