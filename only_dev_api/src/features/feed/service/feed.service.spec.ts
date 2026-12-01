import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { FEED_CACHE_KEY, FeedService } from './feed.service.js';
import { Course } from '../../courses/schemas/course.schema.js';
import { Section } from '../../courses/schemas/section.schema.js';
import { CoursesService } from '../../courses/service/courses.service.js';
import { RedisService } from '../../../common/redis/redis.service.js';

const query = (data: any[]) => ({
  select: vi.fn().mockReturnThis(),
  populate: vi.fn().mockReturnThis(),
  sort: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  lean: vi.fn().mockReturnThis(),
  exec: vi.fn().mockResolvedValue(data),
});

const oid = (s: string) => ({ toString: () => s });

const video = (id: string, order: number, url = `https://cdn/${id}.mp4`) => ({
  _id: oid(id),
  title: `Lesson ${id}`,
  type: 'video',
  order,
  video: { rawUrl: url, thumbnailUrl: `https://cdn/${id}.jpg`, durationSeconds: 30 },
});

const courses = [
  {
    _id: oid('A'),
    title: 'Course A',
    thumbnailUrl: 'https://cdn/A.jpg',
    blurHash: 'LAhash',
    category: 'cat1',
    instructorId: { _id: oid('u1'), fullName: 'Jane Doe', avatarUrl: 'https://cdn/u1.jpg' },
  },
  { _id: oid('B'), title: 'Course B', thumbnailUrl: 'https://cdn/B.jpg', category: 'cat2', instructorId: oid('u2') },
];

const sections = [
  {
    _id: oid('sA1'),
    courseId: oid('A'),
    title: 'Intro A',
    order: 0,
    lessons: [
      video('a2', 1),
      video('a1', 0),
      { _id: oid('aq'), title: 'Quiz', type: 'quiz', order: 2 },
      { _id: oid('ax'), title: 'No URL', type: 'video', order: 3, video: {} },
      video('a3', 4),
    ],
  },
  { _id: oid('sB1'), courseId: oid('B'), title: 'Intro B', order: 0, lessons: [video('b1', 0)] },
];

describe('FeedService', () => {
  let service: FeedService;
  let courseModel: any;
  let sectionModel: any;
  let redis: any;
  let coursesService: any;

  beforeEach(async () => {
    courseModel = { find: vi.fn().mockReturnValue(query(courses)) };
    sectionModel = { find: vi.fn().mockReturnValue(query(sections)) };
    redis = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(undefined),
      del: vi.fn().mockResolvedValue(1),
    };
    coursesService = {
      getEnrolledCourseIdSet: vi.fn().mockResolvedValue(new Set<string>()),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedService,
        { provide: getModelToken(Course.name), useValue: courseModel },
        { provide: getModelToken(Section.name), useValue: sectionModel },
        { provide: RedisService, useValue: redis },
        { provide: CoursesService, useValue: coursesService },
      ],
    }).compile();
    service = module.get(FeedService);
  });

  it('interleaves courses and skips lessons without a playable video', async () => {
    const page = await service.getFeed(undefined, 10);

    expect(page.items.map((i) => i.lectureId)).toEqual(['a1', 'b1', 'a2', 'a3']);
    expect(page.nextCursor).toBeNull();

    const first = page.items[0];
    expect(first).toMatchObject({
      id: 'A_a1',
      sectionId: 'sA1',
      sectionTitle: 'Intro A',
      videoUrl: 'https://cdn/a1.mp4',
      posterUrl: 'https://cdn/a1.jpg',
      blurHash: 'LAhash',
      durationSeconds: 30,
    });
    expect(first.course).toMatchObject({
      id: 'A',
      categoryId: 'cat1',
      isEnrolled: false,
      instructor: { id: 'u1', fullName: 'Jane Doe', avatarUrl: 'https://cdn/u1.jpg' },
    });
    // Unpopulated instructor -> null instead of a broken object.
    expect(page.items[1].course.instructor).toBeNull();
  });

  it('prefers the HLS url when a lesson has one', async () => {
    sections[1].lessons[0].video = { ...sections[1].lessons[0].video, hlsUrl: 'https://cdn/b1.m3u8' } as any;
    const page = await service.getFeed(undefined, 10);
    expect(page.items.find((i) => i.lectureId === 'b1')?.videoUrl).toBe('https://cdn/b1.m3u8');
    delete (sections[1].lessons[0].video as any).hlsUrl;
  });

  it('hides new uploads until HLS is ready, keeps legacy and ready lessons', async () => {
    const extra = {
      _id: oid('sB2'),
      courseId: oid('B'),
      title: 'More B',
      order: 1,
      lessons: [
        { ...video('up', 0), video: { rawUrl: 'https://cdn/up.mp4', status: 'uploaded' } },
        { ...video('pr', 1), video: { rawUrl: 'https://cdn/pr.mp4', status: 'processing' } },
        { ...video('fa', 2), video: { rawUrl: 'https://cdn/fa.mp4', status: 'failed' } },
        {
          ...video('ok', 3),
          video: { rawUrl: 'https://cdn/ok.mp4', hlsUrl: 'https://cdn/ok/master.m3u8', status: 'ready' },
        },
      ],
    };
    sectionModel.find.mockReturnValue(query([...sections, extra]));

    const page = await service.getFeed(undefined, 30);
    const ids = page.items.map((i) => i.lectureId);

    expect(ids).toContain('a1'); // legacy (no status) raw MP4
    expect(ids).toContain('ok');
    expect(page.items.find((i) => i.lectureId === 'ok')?.videoUrl).toBe('https://cdn/ok/master.m3u8');
    expect(ids).not.toContain('up');
    expect(ids).not.toContain('pr');
    expect(ids).not.toContain('fa');
  });

  it('paginates with an opaque cursor', async () => {
    const p1 = await service.getFeed(undefined, 3);
    expect(p1.items.map((i) => i.lectureId)).toEqual(['a1', 'b1', 'a2']);
    expect(p1.nextCursor).toBe('3');

    const p2 = await service.getFeed(p1.nextCursor!, 3);
    expect(p2.items.map((i) => i.lectureId)).toEqual(['a3']);
    expect(p2.nextCursor).toBeNull();
  });

  it('marks enrolled courses for the signed-in user only', async () => {
    coursesService.getEnrolledCourseIdSet.mockImplementation(async (_ids: string[], userId?: string) =>
      userId === 'user1' ? new Set(['B']) : new Set(),
    );

    const signedIn = await service.getFeed(undefined, 10, 'user1');
    expect(signedIn.items.filter((i) => i.course.isEnrolled).map((i) => i.lectureId)).toEqual(['b1']);
    expect(coursesService.getEnrolledCourseIdSet).toHaveBeenCalledWith(['A', 'B'], 'user1');

    const anonymous = await service.getFeed(undefined, 10);
    expect(anonymous.items.some((i) => i.course.isEnrolled)).toBe(false);
  });

  it('builds once, caches the sequence for 60 s and serves later pages from Redis', async () => {
    await service.getFeed(undefined, 2);
    expect(redis.set).toHaveBeenCalledWith(FEED_CACHE_KEY, expect.any(Array), 60);
    const cached = redis.set.mock.calls[0][1];

    redis.get.mockResolvedValue(cached);
    courseModel.find.mockClear();
    sectionModel.find.mockClear();
    const page = await service.getFeed('2', 2);

    expect(page.items.map((i) => i.lectureId)).toEqual(['a2', 'a3']);
    expect(courseModel.find).not.toHaveBeenCalled();
    expect(sectionModel.find).not.toHaveBeenCalled();
  });

  it('returns an empty page when nothing is published', async () => {
    courseModel.find.mockReturnValue(query([]));
    const page = await service.getFeed(undefined, 10);
    expect(page).toEqual({ items: [], nextCursor: null });
    expect(sectionModel.find).not.toHaveBeenCalled();
  });
});
