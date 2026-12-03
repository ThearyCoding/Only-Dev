import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Course } from '../../courses/schemas/course.schema.js';
import { RolesService } from '../../roles/service/roles.service.js';
import { User } from '../schemas/user.schema.js';
import { UsersService } from './users.service.js';

describe('UsersService Instructor Profile Unit Tests', () => {
  let service: UsersService;
  let mockUserModel: any;
  let mockCourseModel: any;

  const instructorId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    mockUserModel = {
      findById: vi.fn(),
    };
    mockCourseModel = {
      find: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: getModelToken(Course.name), useValue: mockCourseModel },
        { provide: RolesService, useValue: { findByName: vi.fn() } },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('throws NotFoundException when instructor does not exist', async () => {
    mockUserModel.findById.mockReturnValue({
      select: () => ({
        lean: () => ({ exec: vi.fn().mockResolvedValue(null) }),
      }),
    });

    await expect(service.getInstructorPublicProfile(instructorId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns instructor info, published courses, and aggregated student count', async () => {
    mockUserModel.findById.mockReturnValue({
      select: () => ({
        lean: () => ({
          exec: vi.fn().mockResolvedValue({
            _id: instructorId,
            fullName: 'Sarah Connor',
            headline: 'Senior Flutter Architect',
          }),
        }),
      }),
    });
    mockCourseModel.find.mockReturnValue({
      select: () => ({
        sort: () => ({
          lean: () => ({
            exec: vi.fn().mockResolvedValue([
              { _id: 'c1', title: 'Flutter', enrollmentCounts: 120 },
              { _id: 'c2', title: 'Dart', enrollmentCounts: 80 },
            ]),
          }),
        }),
      }),
    });

    const result = await service.getInstructorPublicProfile(instructorId);

    expect(result.instructor.fullName).toBe('Sarah Connor');
    expect(result.stats.totalCourses).toBe(2);
    expect(result.stats.totalStudents).toBe(200);
    expect(result.courses).toHaveLength(2);
  });

  it('updates notification preferences while preserving existing flags', async () => {
    const userDoc: any = {
      notificationPreferences: {
        announcements: true,
        discussionReplies: true,
        promotions: true,
        quizReminders: true,
      },
      save: vi.fn().mockResolvedValue(true),
    };
    mockUserModel.findById.mockResolvedValue(userDoc);

    const updated = await service.updateNotificationPreferences(instructorId, {
      promotions: false,
    });

    expect(updated.promotions).toBe(false);
    expect(updated.announcements).toBe(true);
    expect(userDoc.save).toHaveBeenCalledTimes(1);
  });
});
