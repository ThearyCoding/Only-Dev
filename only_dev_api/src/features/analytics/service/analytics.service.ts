import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { Enrollment, EnrollmentDocument } from '../../enrollments/schemas/enrollment.schema.js';
import {
  UserCourseProgress,
  UserCourseProgressDocument,
} from '../../enrollments/schemas/progress.schema.js';
import { User, UserDocument } from '../../users/schemas/user.schema.js';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(UserCourseProgress.name)
    private readonly progressModel: Model<UserCourseProgressDocument>,
  ) {}

  async getOverview() {
    const [
      totalUsers,
      totalCourses,
      publishedCourses,
      draftCourses,
      activeEnrollments,
      completedEnrollments,
      revenueResult,
      recentEnrollments,
    ] = await Promise.all([
      this.userModel.countDocuments(),
      this.courseModel.countDocuments(),
      this.courseModel.countDocuments({ status: 'published' }),
      this.courseModel.countDocuments({ status: 'draft' }),
      this.enrollmentModel.countDocuments({ status: 'active' }),
      this.progressModel.countDocuments({ isCompleted: true }),
      this.enrollmentModel.aggregate([
        { $match: { status: 'active', 'pricePaid.currency': 'USD' } },
        { $group: { _id: null, total: { $sum: '$pricePaid.amount' } } },
      ]),
      this.enrollmentModel
        .find()
        .populate('userId', 'fullName email')
        .populate('courseId', 'title')
        .sort({ enrolledAt: -1 })
        .limit(5)
        .lean()
        .exec(),
    ]);

    const totalRevenueUsd = revenueResult[0]?.total ?? 0;

    return {
      totalUsers,
      totalCourses,
      publishedCourses,
      draftCourses,
      activeEnrollments,
      completedEnrollments,
      totalRevenueUsd,
      recentEnrollments,
    };
  }
}
