import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../courses/schemas/course.schema.js';
import { Bookmark } from '../schemas/bookmark.schema.js';
import { BookmarksService } from './bookmarks.service.js';

describe('BookmarksService Unit Tests', () => {
  let service: BookmarksService;
  let mockBookmarkModel: any;
  let mockCourseModel: any;

  const userId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();
  const bookmarkId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockBookmarkModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({ _id: bookmarkId, ...data });
    }
    MockBookmarkModel.findOne = vi.fn();
    MockBookmarkModel.find = vi.fn();
    MockBookmarkModel.deleteOne = vi.fn();

    mockBookmarkModel = MockBookmarkModel;
    mockCourseModel = { findById: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookmarksService,
        { provide: getModelToken(Bookmark.name), useValue: mockBookmarkModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
      ],
    }).compile();

    service = module.get<BookmarksService>(BookmarksService);
  });

  it('adds bookmark when not already bookmarked', async () => {
    mockBookmarkModel.findOne.mockResolvedValue(null);
    mockCourseModel.findById.mockResolvedValue({ _id: courseId });

    const res = await service.toggle(userId, courseId);
    expect(res).toEqual({ bookmarked: true, courseId });
  });

  it('removes bookmark when already bookmarked', async () => {
    mockBookmarkModel.findOne.mockResolvedValue({ _id: bookmarkId });
    mockBookmarkModel.deleteOne.mockResolvedValue({ deletedCount: 1 });

    const res = await service.toggle(userId, courseId);
    expect(res).toEqual({ bookmarked: false, courseId });
  });

  it('throws NotFoundException when toggling bookmark for missing course', async () => {
    mockBookmarkModel.findOne.mockResolvedValue(null);
    mockCourseModel.findById.mockResolvedValue(null);

    await expect(service.toggle(userId, courseId)).rejects.toThrow(
      NotFoundException,
    );
  });
});
