import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { RedisService } from '../../../common/redis/redis.service.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { CreateReviewDto, ModerateReviewDto } from '../dto/review.dto.js';
import { Review, ReviewDocument } from '../schemas/review.schema.js';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly redisService: RedisService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  private async recalculateCourseRating(courseId: mongoose.Types.ObjectId): Promise<void> {
    const stats = await this.reviewModel.aggregate([
      { $match: { courseId, status: 'published' } },
      {
        $group: {
          _id: null,
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    const ratingAvg = stats[0]?.avg ? Number(stats[0].avg.toFixed(2)) : 0;
    const ratingCount = stats[0]?.count ?? 0;

    await this.courseModel.findByIdAndUpdate(courseId, {
      ratingAvg,
      ratingCount,
    });
    await this.redisService.delByPattern('catalog:courses:*');
  }

  async createOrUpdate(courseId: string, userId: string, dto: CreateReviewDto) {
    const courseObjId = new mongoose.Types.ObjectId(courseId);
    const userObjId = new mongoose.Types.ObjectId(userId);

    const course = await this.courseModel.findById(courseObjId);
    if (!course) throw new NotFoundException('Course not found');

    const review = await this.reviewModel
      .findOneAndUpdate(
        { courseId: courseObjId, userId: userObjId },
        {
          $set: {
            courseId: courseObjId,
            userId: userObjId,
            rating: dto.rating,
            comment: dto.comment ?? '',
            status: 'published',
          },
        },
        { upsert: true, new: true },
      )
      .exec();

    await this.recalculateCourseRating(courseObjId);
    return review;
  }

  async findByCoursePublic(courseId: string) {
    return this.reviewModel
      .find({
        courseId: new mongoose.Types.ObjectId(courseId),
        status: 'published',
      })
      .populate('userId', 'fullName avatarUrl')
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async findAllForModeration(
    query: { page?: number; limit?: number; status?: string; courseId?: string },
    userId: string,
    userRole: string,
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const isSuperOrAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';

    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;

    if (query.courseId && mongoose.isValidObjectId(query.courseId)) {
      filter.courseId = new mongoose.Types.ObjectId(query.courseId);
    } else if (!isSuperOrAdmin) {
      const ownCourses = await this.courseModel
        .find({ instructorId: new mongoose.Types.ObjectId(userId) })
        .select('_id')
        .lean()
        .exec();
      filter.courseId = { $in: ownCourses.map((c) => c._id) };
    }

    const [reviews, total] = await Promise.all([
      this.reviewModel
        .find(filter)
        .populate('userId', 'fullName email avatarUrl')
        .populate('courseId', 'title')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.reviewModel.countDocuments(filter),
    ]);

    return {
      reviews,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async moderate(reviewId: string, dto: ModerateReviewDto, adminUserId: string) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');

    review.status = dto.status;
    review.moderatedBy = new mongoose.Types.ObjectId(adminUserId);
    review.moderatedAt = new Date();
    const saved = await review.save();

    await this.recalculateCourseRating(review.courseId);
    await this.auditService?.log({
      actorId: adminUserId,
      action: 'review.moderated',
      resourceType: 'review',
      resourceId: reviewId,
      summary: `Moderated review ${reviewId} to ${dto.status}`,
    });
    return saved;
  }

  async delete(reviewId: string) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');

    await this.reviewModel.findByIdAndDelete(reviewId);
    await this.recalculateCourseRating(review.courseId);
    await this.auditService?.log({
      action: 'review.deleted',
      resourceType: 'review',
      resourceId: reviewId,
      summary: `Deleted review ${reviewId}`,
    });
    return { success: true, message: 'Review deleted' };
  }
}
