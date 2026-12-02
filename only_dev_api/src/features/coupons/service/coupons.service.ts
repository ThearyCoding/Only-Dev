import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { CreateCouponDto } from '../dto/coupon.dto.js';
import { Coupon, CouponDocument } from '../schemas/coupon.schema.js';

@Injectable()
export class CouponsService {
  constructor(
    @InjectModel(Coupon.name)
    private readonly couponModel: Model<CouponDocument>,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  async create(dto: CreateCouponDto, actorId?: string): Promise<CouponDocument> {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.couponModel.findOne({ code });
    if (existing) {
      throw new ConflictException(`Coupon code '${code}' already exists`);
    }

    const coupon = new this.couponModel({
      code,
      discountPercent: dto.discountPercent,
      courseId: dto.courseId ? new mongoose.Types.ObjectId(dto.courseId) : undefined,
      maxUses: dto.maxUses,
      usedCount: 0,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      isActive: true,
    });

    const saved = await coupon.save();
    await this.auditService?.log({
      actorId,
      action: 'coupon.created',
      resourceType: 'coupon',
      resourceId: saved._id?.toString(),
      summary: `Created coupon ${code} (${dto.discountPercent}% off)`,
    });
    return saved;
  }

  async validate(codeInput: string, courseId?: string) {
    const code = codeInput.trim().toUpperCase();
    const coupon = await this.couponModel.findOne({ code }).lean().exec();
    if (!coupon || !coupon.isActive) {
      throw new NotFoundException('Invalid or inactive promo code');
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      throw new BadRequestException('This promo code has expired');
    }

    if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses) {
      throw new BadRequestException('This promo code has reached its usage limit');
    }

    if (coupon.courseId && courseId && coupon.courseId.toString() !== courseId) {
      throw new BadRequestException('This promo code is not valid for this course');
    }

    return {
      valid: true,
      code: coupon.code,
      discountPercent: coupon.discountPercent,
      courseId: coupon.courseId?.toString() ?? null,
    };
  }

  async applyAndIncrement(codeInput: string, courseId: string) {
    const validated = await this.validate(codeInput, courseId);
    await this.couponModel.updateOne(
      { code: validated.code },
      { $inc: { usedCount: 1 } },
    );
    return validated;
  }

  async listForAdmin(query: { page?: number; limit?: number; active?: string }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const filter: Record<string, unknown> = {};
    if (query.active === 'true') filter.isActive = true;
    if (query.active === 'false') filter.isActive = false;

    const [coupons, total] = await Promise.all([
      this.couponModel
        .find(filter)
        .populate('courseId', 'title')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.couponModel.countDocuments(filter),
    ]);

    return {
      coupons,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async toggleActive(id: string, actorId?: string): Promise<CouponDocument> {
    const coupon = await this.couponModel.findById(id);
    if (!coupon) throw new NotFoundException('Coupon not found');

    coupon.isActive = !coupon.isActive;
    const saved = await coupon.save();
    await this.auditService?.log({
      actorId,
      action: saved.isActive ? 'coupon.activated' : 'coupon.deactivated',
      resourceType: 'coupon',
      resourceId: saved._id?.toString(),
      summary: `${saved.isActive ? 'Activated' : 'Deactivated'} coupon ${saved.code}`,
    });
    return saved;
  }

  async remove(id: string, actorId?: string) {
    const coupon = await this.couponModel.findById(id);
    if (!coupon) throw new NotFoundException('Coupon not found');

    await this.couponModel.deleteOne({ _id: coupon._id });
    await this.auditService?.log({
      actorId,
      action: 'coupon.deleted',
      resourceType: 'coupon',
      resourceId: id,
      summary: `Deleted coupon ${coupon.code}`,
    });
    return { deleted: true };
  }
}
