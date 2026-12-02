import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { Bookmark, BookmarkDocument } from '../schemas/bookmark.schema.js';

@Injectable()
export class BookmarksService {
  constructor(
    @InjectModel(Bookmark.name)
    private readonly bookmarkModel: Model<BookmarkDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async getMyBookmarks(userId: string) {
    return this.bookmarkModel
      .find({ userId: new mongoose.Types.ObjectId(userId) })
      .populate('courseId', 'title thumbnailUrl price level ratingAverage instructorId categoryId')
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async toggle(userId: string, courseId: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const courseObjId = new mongoose.Types.ObjectId(courseId);

    const existing = await this.bookmarkModel.findOne({
      userId: userObjId,
      courseId: courseObjId,
    });
    if (existing) {
      await this.bookmarkModel.deleteOne({ _id: existing._id });
      return { bookmarked: false, courseId };
    }

    const course = await this.courseModel.findById(courseObjId);
    if (!course) throw new NotFoundException('Course not found');

    const created = new this.bookmarkModel({
      userId: userObjId,
      courseId: courseObjId,
    });
    await created.save();
    return { bookmarked: true, courseId };
  }

  async isBookmarked(userId: string, courseId: string) {
    const existing = await this.bookmarkModel
      .findOne({
        userId: new mongoose.Types.ObjectId(userId),
        courseId: new mongoose.Types.ObjectId(courseId),
      })
      .lean()
      .exec();
    return { bookmarked: Boolean(existing) };
  }
}
