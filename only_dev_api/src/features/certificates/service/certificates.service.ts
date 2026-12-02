import crypto from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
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
    return this.issueCertificate(dto.userId, dto.courseId, 'admin');
  }

  async revoke(id: string) {
    const cert = await this.certificateModel.findById(id);
    if (!cert) throw new NotFoundException('Certificate not found');

    cert.status = 'revoked';
    return cert.save();
  }
}
