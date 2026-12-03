import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { Enrollment, EnrollmentDocument } from '../../enrollments/schemas/enrollment.schema.js';
import { CreatePayoutDto, UpdatePayoutStatusDto } from '../dto/payout.dto.js';
import { Payout, PayoutDocument } from '../schemas/payout.schema.js';

const INSTRUCTOR_SHARE_RATE = 0.8;

@Injectable()
export class PayoutsService {
  constructor(
    @InjectModel(Payout.name) private readonly payoutModel: Model<PayoutDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<EnrollmentDocument>,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  async getEarningsSummary(userId: string, userRole: string) {
    const isSuperOrAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';
    const courseFilter = isSuperOrAdmin
      ? {}
      : { instructorId: new mongoose.Types.ObjectId(userId) };

    const courses = await this.courseModel.find(courseFilter).select('_id').lean().exec();
    const courseIds = courses.map((c) => c._id);

    let grossRevenueUsd = 0;
    if (courseIds.length > 0) {
      const revenueAgg = await this.enrollmentModel.aggregate([
        {
          $match: {
            courseId: { $in: courseIds },
            status: 'active',
            'pricePaid.currency': 'USD',
          },
        },
        { $group: { _id: null, total: { $sum: '$pricePaid.amount' } } },
      ]);
      grossRevenueUsd = revenueAgg[0]?.total ?? 0;
    }

    const instructorShareUsd = Number((grossRevenueUsd * INSTRUCTOR_SHARE_RATE).toFixed(2));
    const platformFeeUsd = Number((grossRevenueUsd - instructorShareUsd).toFixed(2));

    const payoutMatch = isSuperOrAdmin
      ? {}
      : { instructorId: new mongoose.Types.ObjectId(userId) };

    const payoutAgg = await this.payoutModel.aggregate([
      { $match: payoutMatch },
      { $group: { _id: '$status', total: { $sum: '$amountUsd' } } },
    ]);

    const totalsByStatus: Record<string, number> = {};
    for (const row of payoutAgg) {
      totalsByStatus[row._id] = row.total;
    }

    const totalPaidOutUsd = Number((totalsByStatus['paid'] ?? 0).toFixed(2));
    const pendingPayoutsUsd = Number(
      ((totalsByStatus['pending'] ?? 0) + (totalsByStatus['approved'] ?? 0)).toFixed(2),
    );
    const availableBalanceUsd = Math.max(
      0,
      Number((instructorShareUsd - totalPaidOutUsd - pendingPayoutsUsd).toFixed(2)),
    );

    return {
      grossRevenueUsd,
      platformFeeUsd,
      instructorShareUsd,
      totalPaidOutUsd,
      pendingPayoutsUsd,
      availableBalanceUsd,
    };
  }

  async listPayouts(
    query: { page?: number; limit?: number; status?: string },
    userId: string,
    userRole: string,
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const isSuperOrAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';

    const filter: Record<string, unknown> = {};
    if (!isSuperOrAdmin) {
      filter.instructorId = new mongoose.Types.ObjectId(userId);
    }
    if (query.status) {
      filter.status = query.status;
    }

    const [payouts, total] = await Promise.all([
      this.payoutModel
        .find(filter)
        .populate('instructorId', 'fullName email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.payoutModel.countDocuments(filter),
    ]);

    return {
      payouts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async requestPayout(dto: CreatePayoutDto, instructorId: string): Promise<PayoutDocument> {
    const summary = await this.getEarningsSummary(instructorId, 'INSTRUCTOR');
    if (dto.amountUsd > summary.availableBalanceUsd) {
      throw new BadRequestException(
        `Requested amount ($${dto.amountUsd}) exceeds available balance ($${summary.availableBalanceUsd})`,
      );
    }

    const payout = new this.payoutModel({
      instructorId: new mongoose.Types.ObjectId(instructorId),
      amountUsd: dto.amountUsd,
      paymentMethod: dto.paymentMethod ?? 'bank_transfer',
      accountDetails: dto.accountDetails ?? '',
      status: 'pending',
    });

    return payout.save();
  }

  async updateStatus(
    payoutId: string,
    dto: UpdatePayoutStatusDto,
    adminUserId: string,
  ): Promise<PayoutDocument> {
    const payout = await this.payoutModel.findById(payoutId);
    if (!payout) throw new NotFoundException('Payout request not found');

    payout.status = dto.status;
    if (dto.notes !== undefined) payout.notes = dto.notes;
    payout.processedBy = new mongoose.Types.ObjectId(adminUserId);
    payout.processedAt = new Date();

    const saved = await payout.save();
    await this.auditService?.log({
      actorId: adminUserId,
      action: `payout.${dto.status}`,
      resourceType: 'payout',
      resourceId: saved._id?.toString(),
      summary: `Marked payout ${payoutId} as ${dto.status}`,
    });
    return saved;
  }

  async exportCsv(
    query: { status?: string },
    userId: string,
    userRole: string,
  ): Promise<string> {
    const { payouts } = await this.listPayouts(
      { page: 1, limit: 1000, status: query.status },
      userId,
      userRole,
    );

    const escapeCsv = (val: unknown): string => {
      const str = String(val ?? '');
      if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const header = [
      'Date',
      'Instructor',
      'Email',
      'Amount USD',
      'Method',
      'Status',
      'Notes',
    ].join(',');

    const rows = payouts.map((p: any) => [
      escapeCsv(p.createdAt ? new Date(p.createdAt).toISOString() : ''),
      escapeCsv(p.instructorId?.fullName ?? ''),
      escapeCsv(p.instructorId?.email ?? ''),
      escapeCsv(Number(p.amountUsd ?? 0).toFixed(2)),
      escapeCsv(p.paymentMethod ?? ''),
      escapeCsv(p.status ?? ''),
      escapeCsv(p.notes ?? ''),
    ].join(','));

    return [header, ...rows].join('\n');
  }
}
