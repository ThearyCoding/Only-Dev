import crypto from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import {
  UserCourseProgress,
  UserCourseProgressDocument,
} from '../../enrollments/schemas/progress.schema.js';
import { IssueCertificateDto } from '../dto/certificate.dto.js';
import { Certificate, CertificateDocument } from '../schemas/certificate.schema.js';

@Injectable()
export class CertificatesService {
  constructor(
    @InjectModel(Certificate.name)
    private readonly certificateModel: Model<CertificateDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(UserCourseProgress.name)
    private readonly progressModel: Model<UserCourseProgressDocument>,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  private generateCode(): string {
    const year = new Date().getFullYear();
    const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `OD-${year}-${hex}`;
  }

  async issueCertificate(
    userId: string,
    courseId: string,
    issuedBy: 'system' | 'admin' = 'system',
  ): Promise<CertificateDocument> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const courseObjId = new mongoose.Types.ObjectId(courseId);

    const course = await this.courseModel.findById(courseObjId);
    if (!course) throw new NotFoundException('Course not found');

    const existing = await this.certificateModel.findOne({
      userId: userObjId,
      courseId: courseObjId,
    });
    if (existing) {
      if (existing.status === 'revoked' && issuedBy === 'admin') {
        existing.status = 'active';
        existing.issuedAt = new Date();
        return existing.save();
      }
      return existing;
    }

    const cert = new this.certificateModel({
      certificateCode: this.generateCode(),
      userId: userObjId,
      courseId: courseObjId,
      issuedAt: new Date(),
      status: 'active',
      issuedBy,
    });

    return cert.save();
  }

  async claimMyCertificate(userId: string, courseId: string): Promise<CertificateDocument> {
    const progress = await this.progressModel
      .findOne({
        userId: new mongoose.Types.ObjectId(userId),
        courseId: new mongoose.Types.ObjectId(courseId),
      })
      .lean()
      .exec();

    if (!progress || (!progress.isCompleted && progress.percentComplete < 100)) {
      throw new BadRequestException('Complete 100% of the course to claim your certificate');
    }

    return this.issueCertificate(userId, courseId, 'system');
  }

  async getMyCertificates(userId: string) {
    return this.certificateModel
      .find({
        userId: new mongoose.Types.ObjectId(userId),
        status: 'active',
      })
      .populate('courseId', 'title thumbnailUrl level')
      .sort({ issuedAt: -1 })
      .lean()
      .exec();
  }

  async verifyByCode(code: string) {
    const cert = await this.certificateModel
      .findOne({ certificateCode: code.trim().toUpperCase() })
      .populate('userId', 'fullName email')
      .populate('courseId', 'title level thumbnailUrl')
      .lean()
      .exec();

    if (!cert) {
      throw new NotFoundException('Certificate not found');
    }

    return cert;
  }

  async listForAdmin(query: { page?: number; limit?: number; status?: string }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;

    const [certificates, total] = await Promise.all([
      this.certificateModel
        .find(filter)
        .populate('userId', 'fullName email')
        .populate('courseId', 'title')
        .sort({ issuedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.certificateModel.countDocuments(filter),
    ]);

    return {
      certificates,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async adminIssue(dto: IssueCertificateDto) {
    const cert = await this.issueCertificate(dto.userId, dto.courseId, 'admin');
    await this.auditService?.log({
      action: 'certificate.issued',
      resourceType: 'certificate',
      resourceId: cert._id.toString(),
      summary: `Admin issued certificate ${cert.certificateCode} for course ${dto.courseId}`,
      metadata: { userId: dto.userId, courseId: dto.courseId },
    });
    return cert;
  }

  async revoke(id: string) {
    const cert = await this.certificateModel.findById(id);
    if (!cert) throw new NotFoundException('Certificate not found');

    cert.status = 'revoked';
    const saved = await cert.save();
    await this.auditService?.log({
      action: 'certificate.revoked',
      resourceType: 'certificate',
      resourceId: saved._id.toString(),
      summary: `Revoked certificate ${saved.certificateCode ?? id}`,
    });
    return saved;
  }
}
