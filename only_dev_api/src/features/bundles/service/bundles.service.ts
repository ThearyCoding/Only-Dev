import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { CouponsService } from '../../coupons/service/coupons.service.js';
import { EnrollmentsService } from '../../enrollments/service/enrollments.service.js';
import { CreateBundleDto, UpdateBundleDto } from '../dto/bundle.dto.js';
import { Bundle, BundleDocument } from '../schemas/bundle.schema.js';

@Injectable()
export class BundlesService {
  constructor(
    @InjectModel(Bundle.name)
    private readonly bundleModel: Model<BundleDocument>,
    @Optional() private readonly auditService?: AuditService,
    @Optional() private readonly enrollmentsService?: EnrollmentsService,
    @Optional() private readonly couponsService?: CouponsService,
  ) {}

  async listPublic() {
    return this.bundleModel
      .find({ isPublished: true })
      .populate('courseIds', 'title thumbnailUrl price level categoryId')
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async listForAdmin(query: { page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));

    const [bundles, total] = await Promise.all([
      this.bundleModel
        .find()
        .populate('courseIds', 'title price')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.bundleModel.countDocuments(),
    ]);

    return {
      bundles,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(dto: CreateBundleDto, actorId?: string) {
    const doc = new this.bundleModel({
      title: dto.title.trim(),
      description: dto.description.trim(),
      thumbnailUrl: dto.thumbnailUrl ?? '',
      courseIds: dto.courseIds.map((id) => new mongoose.Types.ObjectId(id)),
      price: dto.price,
      discountPercent: dto.discountPercent ?? 0,
      isPublished: dto.isPublished ?? true,
    });

    const saved = await doc.save();
    await this.auditService?.log({
      actorId,
      action: 'bundle.created',
      resourceType: 'bundle',
      resourceId: saved._id?.toString(),
      summary: `Created course bundle "${saved.title}" ($${saved.price})`,
    });
    return saved;
  }

  async findById(id: string) {
    const bundle = await this.bundleModel
      .findById(id)
      .populate('courseIds', 'title price')
      .lean()
      .exec();
    if (!bundle) throw new NotFoundException('Bundle not found');
    return bundle;
  }

  async update(id: string, dto: UpdateBundleDto, actorId?: string) {
    const bundle = await this.bundleModel.findById(id);
    if (!bundle) throw new NotFoundException('Bundle not found');

    if (dto.title !== undefined) bundle.title = dto.title.trim();
    if (dto.description !== undefined) bundle.description = dto.description.trim();
    if (dto.thumbnailUrl !== undefined) bundle.thumbnailUrl = dto.thumbnailUrl;
    if (dto.courseIds !== undefined) {
      bundle.courseIds = dto.courseIds.map(
        (cid) => new mongoose.Types.ObjectId(cid),
      );
    }
    if (dto.price !== undefined) bundle.price = dto.price;
    if (dto.discountPercent !== undefined) {
      bundle.discountPercent = dto.discountPercent;
    }
    if (dto.isPublished !== undefined) bundle.isPublished = dto.isPublished;

    const saved = await bundle.save();
    await this.auditService?.log({
      actorId,
      action: 'bundle.updated',
      resourceType: 'bundle',
      resourceId: id,
      summary: `Updated bundle "${saved.title}" ($${saved.price})`,
    });
    return saved;
  }

  async togglePublish(id: string, actorId?: string) {
    const bundle = await this.bundleModel.findById(id);
    if (!bundle) throw new NotFoundException('Bundle not found');

    bundle.isPublished = !bundle.isPublished;
    const saved = await bundle.save();
    await this.auditService?.log({
      actorId,
      action: saved.isPublished ? 'bundle.published' : 'bundle.unpublished',
      resourceType: 'bundle',
      resourceId: id,
      summary: `${saved.isPublished ? 'Published' : 'Unpublished'} bundle "${saved.title}"`,
    });
    return saved;
  }

  async enrollBundle(id: string, userId: string, couponCode?: string) {
    const bundle = await this.bundleModel.findById(id).lean().exec();
    if (!bundle || !bundle.isPublished) {
      throw new NotFoundException('Bundle not found');
    }

    const courseIds = (bundle.courseIds ?? []).map((cid) => cid.toString());
    let finalAmount = bundle.price;
    let discountApplied = 0;

    if (couponCode && couponCode.trim().length > 0 && this.couponsService) {
      const applied = await this.couponsService.applyAndIncrement(
        couponCode,
        courseIds[0] ?? '',
      );
      discountApplied = applied.discountPercent;
      finalAmount = Number(
        (finalAmount * (1 - applied.discountPercent / 100)).toFixed(2),
      );
    }

    const enrolledCourseIds: string[] = [];
    for (let idx = 0; idx < courseIds.length; idx += 1) {
      const courseId = courseIds[idx];
      if (this.enrollmentsService) {
        await this.enrollmentsService.enroll(userId, {
          courseId,
          enrollmentType: finalAmount === 0 ? 'free' : 'paid',
          pricePaid: {
            amount: idx === 0 ? finalAmount : 0,
            currency: 'USD',
            paymentMethod: 'bundle',
          },
        });
      }
      enrolledCourseIds.push(courseId);
    }

    await this.bundleModel
      .updateOne({ _id: bundle._id }, { $inc: { enrolledCount: 1 } })
      .exec?.();

    await this.auditService?.log({
      actorId: userId,
      action: 'bundle.enrolled',
      resourceType: 'bundle',
      resourceId: id,
      summary: `Enrolled in bundle "${bundle.title}" (${enrolledCourseIds.length} courses, $${finalAmount})`,
    });

    return {
      bundleId: id,
      enrolledCourseIds,
      enrolledCount: enrolledCourseIds.length,
      finalAmount,
      discountApplied,
    };
  }

  async remove(id: string, actorId?: string) {
    const bundle = await this.bundleModel.findById(id);
    if (!bundle) throw new NotFoundException('Bundle not found');

    await this.bundleModel.deleteOne({ _id: bundle._id });
    await this.auditService?.log({
      actorId,
      action: 'bundle.deleted',
      resourceType: 'bundle',
      resourceId: id,
      summary: `Deleted bundle "${bundle.title}"`,
    });
    return { deleted: true };
  }
}
