import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../courses/schemas/course.schema.js';
import { UserCourseProgress } from '../../enrollments/schemas/progress.schema.js';
import { Certificate } from '../schemas/certificate.schema.js';
import { CertificatesService } from './certificates.service.js';

describe('CertificatesService Unit Tests', () => {
  let service: CertificatesService;
  let mockCertModel: any;
  let mockCourseModel: any;
  let mockProgressModel: any;

  const userId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();
  const certId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockCertModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({
        _id: certId,
        ...data,
      });
    }
    MockCertModel.findOne = vi.fn();
    MockCertModel.findById = vi.fn();
    MockCertModel.find = vi.fn();
    MockCertModel.countDocuments = vi.fn();

    mockCertModel = MockCertModel;
    mockCourseModel = {
      findById: vi.fn(),
    };
    mockProgressModel = {
      findOne: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificatesService,
        { provide: getModelToken(Certificate.name), useValue: mockCertModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
        {
          provide: getModelToken(UserCourseProgress.name),
          useValue: mockProgressModel,
        },
      ],
    }).compile();

    service = module.get<CertificatesService>(CertificatesService);
  });

  it('throws NotFoundException when issuing certificate for a missing course', async () => {
    mockCourseModel.findById.mockResolvedValue(null);

    await expect(service.issueCertificate(userId, courseId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('issues a new active certificate with OD-YYYY-HEX code', async () => {
    mockCourseModel.findById.mockResolvedValue({ _id: courseId, title: 'NestJS' });
    mockCertModel.findOne.mockResolvedValue(null);

    const result = await service.issueCertificate(userId, courseId, 'system');

    expect(result.status).toBe('active');
    expect(result.issuedBy).toBe('system');
    expect(result.certificateCode).toMatch(/^OD-\d{4}-[A-F0-9]{8}$/);
  });

  it('reactivates a revoked certificate when re-issued by admin', async () => {
    const saveMock = vi.fn().mockResolvedValue({
      _id: certId,
      status: 'active',
    });
    mockCourseModel.findById.mockResolvedValue({ _id: courseId });
    mockCertModel.findOne.mockResolvedValue({
      _id: certId,
      status: 'revoked',
      save: saveMock,
    });

    const result = await service.issueCertificate(userId, courseId, 'admin');

    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('active');
  });

  it('throws BadRequestException on claimMyCertificate when progress < 100%', async () => {
    mockProgressModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          isCompleted: false,
          percentComplete: 60,
        }),
      }),
    });

    await expect(service.claimMyCertificate(userId, courseId)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('claims certificate when course progress is completed', async () => {
    mockProgressModel.findOne.mockReturnValue({
      lean: () => ({
        exec: vi.fn().mockResolvedValue({
          isCompleted: true,
          percentComplete: 100,
        }),
      }),
    });
    mockCourseModel.findById.mockResolvedValue({ _id: courseId });
    mockCertModel.findOne.mockResolvedValue(null);

    const result = await service.claimMyCertificate(userId, courseId);
    expect(result.status).toBe('active');
  });

  it('normalizes code on verifyByCode and throws NotFoundException if missing', async () => {
    mockCertModel.findOne.mockReturnValue({
      populate: () => ({
        populate: () => ({
          lean: () => ({
            exec: vi.fn().mockResolvedValue(null),
          }),
        }),
      }),
    });

    await expect(service.verifyByCode('  od-2026-abcd1234  ')).rejects.toThrow(
      NotFoundException,
    );
    expect(mockCertModel.findOne).toHaveBeenCalledWith({
      certificateCode: 'OD-2026-ABCD1234',
    });
  });

  it('revokes an active certificate', async () => {
    const certDoc = {
      _id: certId,
      status: 'active',
      save: vi.fn().mockResolvedValue({ _id: certId, status: 'revoked' }),
    };
    mockCertModel.findById.mockResolvedValue(certDoc);

    const result = await service.revoke(certId);
    expect(certDoc.status).toBe('revoked');
    expect(result.status).toBe('revoked');
  });
});
