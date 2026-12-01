import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException } from '@nestjs/common';
import mongoose from 'mongoose';
import { CoursesService } from './courses.service.js';
import { Course } from '../schemas/course.schema.js';
import { Section } from '../schemas/section.schema.js';
import { Enrollment } from '../../enrollments/schemas/enrollment.schema.js';
import { RedisService } from '../../../common/redis/redis.service.js';

describe('CoursesService - findById with Enrollment Check', () => {
  let service: CoursesService;
  let mockCourseModel: any;
  let mockSectionModel: any;
  let mockEnrollmentModel: any;
  let mockRedisService: any;

  const validCourseId = new mongoose.Types.ObjectId().toString();
  const validUserId = new mongoose.Types.ObjectId().toString();
  const validEnrollmentId = new mongoose.Types.ObjectId().toString();

  const sampleCourse = {
    _id: validCourseId,
    title: 'Flutter & NestJS Masterclass',
    price: 0,
    status: 'published',
  };

  beforeEach(async () => {
    mockCourseModel = {
      findById: vi.fn(),
      find: vi.fn(),
      findOne: vi.fn(),
    };

    mockSectionModel = {
      find: vi.fn(),
    };

    mockEnrollmentModel = {
      findOne: vi.fn(),
      find: vi.fn(),
    };

    mockRedisService = {
      get: vi.fn(),
      set: vi.fn(),
      del: vi.fn(),
      delByPattern: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getModelToken(Course.name),
          useValue: mockCourseModel,
        },
        {
          provide: getModelToken(Section.name),
          useValue: mockSectionModel,
        },
        {
          provide: getModelToken(Enrollment.name),
          useValue: mockEnrollmentModel,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findById', () => {
    it('should return course details with isEnrolled=false when no userId is passed', async () => {
      mockCourseModel.findById.mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(sampleCourse),
          }),
        }),
      });

      mockSectionModel.find.mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await service.findById(validCourseId, true);

      expect(result).toBeDefined();
      expect(result.title).toBe('Flutter & NestJS Masterclass');
      expect(result.isEnrolled).toBe(false);
      expect(result.isRegistered).toBe(false);
      expect(result.enrollmentId).toBeUndefined();
      expect(mockEnrollmentModel.findOne).not.toHaveBeenCalled();
    });

    it('should return isEnrolled=true and enrollmentId when user has active enrollment', async () => {
      mockCourseModel.findById.mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(sampleCourse),
          }),
        }),
      });

      mockSectionModel.find.mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      mockEnrollmentModel.findOne.mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue({
            _id: validEnrollmentId,
            userId: validUserId,
            courseId: validCourseId,
            status: 'active',
            enrolledAt: new Date(),
          }),
        }),
      });

      const result = await service.findById(validCourseId, true, validUserId);

      expect(result).toBeDefined();
      expect(result.isEnrolled).toBe(true);
      expect(result.isRegistered).toBe(true);
      expect(result.enrollmentId).toBe(validEnrollmentId);
      expect(mockEnrollmentModel.findOne).toHaveBeenCalled();
    });

    it('should return isEnrolled=false when user is not enrolled', async () => {
      mockCourseModel.findById.mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(sampleCourse),
          }),
        }),
      });

      mockSectionModel.find.mockReturnValue({
        sort: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      mockEnrollmentModel.findOne.mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue(null),
        }),
      });

      const result = await service.findById(validCourseId, true, validUserId);

      expect(result).toBeDefined();
      expect(result.isEnrolled).toBe(false);
      expect(result.isRegistered).toBe(false);
      expect(result.enrollmentId).toBeUndefined();
    });

    it('should throw NotFoundException if course is not found', async () => {
      mockCourseModel.findById.mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(null),
          }),
        }),
      });

      await expect(service.findById(validCourseId, true)).rejects.toThrow(NotFoundException);
    });
  });

  describe('addLessonToSection (Phase 5 auto HLS)', () => {
    const makeSection = () => {
      const lessons: any[] = [];
      const section: any = {
        courseId: new mongoose.Types.ObjectId(validCourseId),
        lessons,
        save: vi.fn(async () => {
          lessons.forEach((l) => (l._id ??= new mongoose.Types.ObjectId()));
          return section;
        }),
      };
      return section;
    };

    beforeEach(() => {
      mockSectionModel.find.mockResolvedValue([]);
      mockCourseModel.findByIdAndUpdate = vi.fn().mockResolvedValue({});
    });

    it('marks a new video upload as uploaded and announces it for processing', async () => {
      const section = makeSection();
      mockSectionModel.findById = vi.fn().mockResolvedValue(section);
      const announced: string[] = [];
      service.lessonVideoAdded$.subscribe((id) => announced.push(id));

      await service.addLessonToSection('sec1', {
        title: 'Intro',
        type: 'video',
        video: { rawUrl: 'https://cdn/raw.mp4' },
      } as any);

      expect(section.lessons[0].video.status).toBe('uploaded');
      expect(announced).toEqual([section.lessons[0]._id.toString()]);
    });

    it('does not process lessons without an upload or that already have HLS', async () => {
      const announced: string[] = [];
      service.lessonVideoAdded$.subscribe((id) => announced.push(id));

      for (const dto of [
        { title: 'Read me', type: 'article' },
        { title: 'HLS', type: 'video', video: { rawUrl: 'https://cdn/a.mp4', hlsUrl: 'https://cdn/a.m3u8' } },
      ]) {
        const section = makeSection();
        mockSectionModel.findById = vi.fn().mockResolvedValue(section);
        await service.addLessonToSection('sec1', dto as any);
        expect(section.lessons[0].video?.status).toBeUndefined();
      }
      expect(announced).toEqual([]);
    });
  });

  describe('findAll with isEnrolled flag', () => {
    it('sets isEnrolled=true for enrolled courses and false for others when userId is provided', async () => {
      const otherCourseId = new mongoose.Types.ObjectId().toString();
      mockRedisService.get.mockResolvedValue({
        courses: [
          { _id: validCourseId, title: 'Enrolled Course' },
          { _id: otherCourseId, title: 'Not Enrolled Course' },
        ],
        total: 2,
        page: 1,
        totalPages: 1,
      });

      mockEnrollmentModel.find.mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([{ courseId: validCourseId }]),
          }),
        }),
      });

      const result = await service.findAll({}, validUserId);
      expect(result.courses[0].isEnrolled).toBe(true);
      expect(result.courses[1].isEnrolled).toBe(false);
    });

    it('sets isEnrolled=false for all courses when no userId is provided', async () => {
      mockRedisService.get.mockResolvedValue({
        courses: [{ _id: validCourseId, title: 'Course 1' }],
        total: 1,
        page: 1,
        totalPages: 1,
      });

      const result = await service.findAll({});
      expect(result.courses[0].isEnrolled).toBe(false);
    });
  });
});

