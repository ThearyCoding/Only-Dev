import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../courses/schemas/course.schema.js';
import { Discussion } from '../schemas/discussion.schema.js';
import { DiscussionsService } from './discussions.service.js';

describe('DiscussionsService Unit Tests', () => {
  let service: DiscussionsService;
  let mockDiscussionModel: any;
  let mockCourseModel: any;

  const userId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();
  const discussionId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockDiscussion(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({
        _id: discussionId,
        ...data,
      });
    }
    MockDiscussion.findById = vi.fn();
    MockDiscussion.find = vi.fn();
    MockDiscussion.countDocuments = vi.fn();
    MockDiscussion.deleteOne = vi.fn();

    mockDiscussionModel = MockDiscussion;
    mockCourseModel = {
      findById: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscussionsService,
        { provide: getModelToken(Discussion.name), useValue: mockDiscussionModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
      ],
    }).compile();

    service = module.get<DiscussionsService>(DiscussionsService);
  });

  it('throws NotFoundException when creating discussion for missing course', async () => {
    mockCourseModel.findById.mockResolvedValue(null);

    await expect(
      service.create(userId, {
        courseId,
        title: 'How does Riverpod work?',
        body: 'Looking for an example.',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('marks reply as instructor reply when role is instructor/admin', async () => {
    const doc = {
      _id: discussionId,
      replies: [] as any[],
      save: vi.fn().mockResolvedValue(true),
    };
    mockDiscussionModel.findById
      .mockResolvedValueOnce(doc)
      .mockReturnValueOnce({
        populate: () => ({
          populate: () => ({
            lean: () => ({
              exec: vi.fn().mockResolvedValue({
                _id: discussionId,
                replies: doc.replies,
              }),
            }),
          }),
        }),
      });

    const updated = await service.addReply(discussionId, userId, 'instructor', {
      body: 'Use StateNotifierProvider.autoDispose.',
    });

    expect(doc.replies).toHaveLength(1);
    expect(doc.replies[0].isInstructorReply).toBe(true);
    expect(updated?._id).toBe(discussionId);
  });

  it('prevents non-author student from resolving another student discussion', async () => {
    mockDiscussionModel.findById.mockResolvedValue({
      _id: discussionId,
      userId: new mongoose.Types.ObjectId(userId),
      isResolved: false,
    });

    await expect(
      service.toggleResolved(discussionId, otherUserId, 'student'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows author to toggle resolved status', async () => {
    const doc = {
      _id: discussionId,
      userId: new mongoose.Types.ObjectId(userId),
      isResolved: false,
      save: vi.fn().mockResolvedValue({ _id: discussionId, isResolved: true }),
    };
    mockDiscussionModel.findById.mockResolvedValue(doc);

    const result = await service.toggleResolved(discussionId, userId, 'student');
    expect(doc.isResolved).toBe(true);
    expect(result.isResolved).toBe(true);
  });
});
