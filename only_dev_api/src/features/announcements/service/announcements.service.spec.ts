import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../courses/schemas/course.schema.js';
import { Announcement } from '../schemas/announcement.schema.js';
import { AnnouncementsService } from './announcements.service.js';

describe('AnnouncementsService Unit Tests', () => {
  let service: AnnouncementsService;
  let mockAnnouncementModel: any;
  let mockCourseModel: any;

  const userId = new mongoose.Types.ObjectId().toString();
  const courseId = new mongoose.Types.ObjectId().toString();
  const annId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockAnnouncementModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({ _id: annId, ...data });
    }
    MockAnnouncementModel.find = vi.fn();
    MockAnnouncementModel.findById = vi.fn();
    MockAnnouncementModel.countDocuments = vi.fn();
    MockAnnouncementModel.deleteOne = vi.fn();

    mockAnnouncementModel = MockAnnouncementModel;
    mockCourseModel = { findById: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnnouncementsService,
        { provide: getModelToken(Announcement.name), useValue: mockAnnouncementModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
      ],
    }).compile();

    service = module.get<AnnouncementsService>(AnnouncementsService);
  });

  it('throws NotFoundException when creating announcement for missing course', async () => {
    mockCourseModel.findById.mockResolvedValue(null);

    await expect(
      service.create(userId, {
        courseId,
        title: 'New Lesson Added',
        body: 'Check out module 5.',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('creates an announcement for an existing course', async () => {
    mockCourseModel.findById.mockResolvedValue({ _id: courseId, title: 'Flutter' });

    const created = await service.create(userId, {
      courseId,
      title: 'Live Q&A Friday',
      body: 'Join us at 5pm UTC.',
      isPinned: true,
    });

    expect(created.title).toBe('Live Q&A Friday');
    expect(created.isPinned).toBe(true);
  });

  it('deletes an existing announcement', async () => {
    mockAnnouncementModel.findById.mockResolvedValue({
      _id: annId,
      title: 'Old Update',
    });
    mockAnnouncementModel.deleteOne.mockResolvedValue({ deletedCount: 1 });

    const res = await service.remove(annId, userId);
    expect(res).toEqual({ deleted: true });
  });
});
