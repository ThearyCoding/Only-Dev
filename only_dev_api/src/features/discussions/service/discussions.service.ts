import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { CreateDiscussionDto, ReplyDiscussionDto } from '../dto/discussion.dto.js';
import { Discussion, DiscussionDocument } from '../schemas/discussion.schema.js';

@Injectable()
export class DiscussionsService {
  constructor(
    @InjectModel(Discussion.name)
    private readonly discussionModel: Model<DiscussionDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  async listByCourse(
    courseId: string,
    query: { lessonId?: string; page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(50, Number(query.limit || 20)));
    const filter: Record<string, unknown> = {
      courseId: new mongoose.Types.ObjectId(courseId),
    };
    if (query.lessonId) {
      filter.lessonId = new mongoose.Types.ObjectId(query.lessonId);
    }

    const [discussions, total] = await Promise.all([
      this.discussionModel
        .find(filter)
        .populate('userId', 'fullName avatarUrl role')
        .populate('replies.userId', 'fullName avatarUrl role')
        .sort({ isPinned: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.discussionModel.countDocuments(filter),
    ]);

    return {
      discussions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(userId: string, dto: CreateDiscussionDto) {
    const course = await this.courseModel.findById(dto.courseId);
    if (!course) throw new NotFoundException('Course not found');

    const doc = new this.discussionModel({
      courseId: new mongoose.Types.ObjectId(dto.courseId),
      lessonId: dto.lessonId ? new mongoose.Types.ObjectId(dto.lessonId) : undefined,
      userId: new mongoose.Types.ObjectId(userId),
      title: dto.title.trim(),
      body: dto.body.trim(),
      isResolved: false,
      isPinned: false,
      replies: [],
    });

    const saved = await doc.save();
    return this.discussionModel
      .findById(saved._id)
      .populate('userId', 'fullName avatarUrl role')
      .lean()
      .exec();
  }

  async addReply(
    discussionId: string,
    userId: string,
    userRole: string,
    dto: ReplyDiscussionDto,
  ) {
    const discussion = await this.discussionModel.findById(discussionId);
    if (!discussion) throw new NotFoundException('Discussion not found');

    const isInstructorReply = ['admin', 'super_admin', 'instructor'].includes(
      (userRole || '').toLowerCase(),
    );

    discussion.replies.push({
      userId: new mongoose.Types.ObjectId(userId),
      body: dto.body.trim(),
      isInstructorReply,
      createdAt: new Date(),
    });

    await discussion.save();
    return this.discussionModel
      .findById(discussion._id)
      .populate('userId', 'fullName avatarUrl role')
      .populate('replies.userId', 'fullName avatarUrl role')
      .lean()
      .exec();
  }

  async toggleResolved(discussionId: string, userId: string, userRole: string) {
    const discussion = await this.discussionModel.findById(discussionId);
    if (!discussion) throw new NotFoundException('Discussion not found');

    const isStaff = ['admin', 'super_admin', 'instructor'].includes(
      (userRole || '').toLowerCase(),
    );
    if (!isStaff && discussion.userId.toString() !== userId) {
      throw new ForbiddenException('Only the author or an instructor can resolve this question');
    }

    discussion.isResolved = !discussion.isResolved;
    const saved = await discussion.save();
    await this.auditService?.log({
      actorId: userId,
      action: saved.isResolved ? 'discussion.resolved' : 'discussion.reopened',
      resourceType: 'discussion',
      resourceId: discussion._id.toString(),
      summary: `${saved.isResolved ? 'Resolved' : 'Reopened'} discussion "${discussion.title}"`,
    });
    return saved;
  }

  async listForAdmin(query: {
    page?: number;
    limit?: number;
    resolved?: string;
    courseId?: string;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 20)));
    const filter: Record<string, unknown> = {};
    if (query.resolved === 'true') filter.isResolved = true;
    if (query.resolved === 'false') filter.isResolved = false;
    if (query.courseId) filter.courseId = new mongoose.Types.ObjectId(query.courseId);

    const [discussions, total] = await Promise.all([
      this.discussionModel
        .find(filter)
        .populate('userId', 'fullName email avatarUrl')
        .populate('courseId', 'title')
        .populate('replies.userId', 'fullName role')
        .sort({ isPinned: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.discussionModel.countDocuments(filter),
    ]);

    return {
      discussions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async remove(discussionId: string, userId: string, userRole: string) {
    const discussion = await this.discussionModel.findById(discussionId);
    if (!discussion) throw new NotFoundException('Discussion not found');

    const isStaff = ['admin', 'super_admin', 'instructor'].includes(
      (userRole || '').toLowerCase(),
    );
    if (!isStaff && discussion.userId.toString() !== userId) {
      throw new ForbiddenException('Not authorized to delete this discussion');
    }

    await this.discussionModel.deleteOne({ _id: discussion._id });
    await this.auditService?.log({
      actorId: userId,
      action: 'discussion.deleted',
      resourceType: 'discussion',
      resourceId: discussion._id.toString(),
      summary: `Deleted discussion "${discussion.title}"`,
    });
    return { deleted: true };
  }
}
