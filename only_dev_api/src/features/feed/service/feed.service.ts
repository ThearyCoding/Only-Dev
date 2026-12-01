import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { Section, SectionDocument } from '../../courses/schemas/section.schema.js';
import { CoursesService } from '../../courses/service/courses.service.js';
import { RedisService } from '../../../common/redis/redis.service.js';

export interface FeedCourse {
  id: string;
  title: string;
  thumbnailUrl: string;
  blurHash: string;
  categoryId: string;
  isEnrolled: boolean;
  instructor: { id: string; fullName: string; avatarUrl: string } | null;
}

export interface FeedItem {
  /** Stable feed id: `<courseId>_<lectureId>`. */
  id: string;
  lectureId: string;
  sectionId: string;
  title: string;
  description: string;
  sectionTitle: string;
  videoUrl: string;
  posterUrl: string;
  blurHash: string;
  durationSeconds: number;
  views: number;
  course: FeedCourse;
}

export interface FeedPage {
  items: FeedItem[];
  nextCursor: string | null;
}

export const FEED_CACHE_KEY = 'feed:sequence';
const FEED_CACHE_TTL_SECONDS = 60;
export const FEED_DEFAULT_LIMIT = 10;
/** Upper bound of courses the feed is built from (keeps the build cheap). */
const FEED_MAX_COURSES = 200;

/**
 * TikTok-style lesson feed (docs/video_fast_start_plan.md, Phase 3).
 *
 * The whole interleaved sequence of playable lessons is built once and cached
 * for 60 s; pages are slices of it, so every page and every user shares one
 * cache entry. `isEnrolled` is per user and applied after the cache read.
 */
@Injectable()
export class FeedService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Section.name) private readonly sectionModel: Model<SectionDocument>,
    private readonly redisService: RedisService,
    private readonly coursesService: CoursesService,
  ) {}

  async getFeed(
    cursor: string | undefined,
    limit: number = FEED_DEFAULT_LIMIT,
    userId?: string,
  ): Promise<FeedPage> {
    const sequence = await this.getSequence();
    const offset = cursor ? Number.parseInt(cursor, 10) || 0 : 0;
    const page = sequence.slice(offset, offset + limit);
    const nextOffset = offset + page.length;

    const enrolled = await this.coursesService.getEnrolledCourseIdSet(
      Array.from(new Set(page.map((i) => i.course.id))),
      userId,
    );

    return {
      items: page.map((item) => ({
        ...item,
        course: { ...item.course, isEnrolled: enrolled.has(item.course.id) },
      })),
      nextCursor: nextOffset < sequence.length ? String(nextOffset) : null,
    };
  }

  async invalidateFeedCache(): Promise<void> {
    await this.redisService.del(FEED_CACHE_KEY);
  }

  private async getSequence(): Promise<FeedItem[]> {
    const cached = await this.redisService.get<FeedItem[]>(FEED_CACHE_KEY);
    if (cached) return cached;
    const sequence = await this.buildSequence();
    await this.redisService.set(FEED_CACHE_KEY, sequence, FEED_CACHE_TTL_SECONDS);
    return sequence;
  }

  private async buildSequence(): Promise<FeedItem[]> {
    const courses: any[] = await this.courseModel
      .find({ status: 'published' })
      .select('title thumbnailUrl blurHash category instructorId enrollmentCounts')
      .populate('instructorId', 'fullName avatarUrl')
      .sort({ enrollmentCounts: -1, ratingAvg: -1, _id: 1 })
      .limit(FEED_MAX_COURSES)
      .lean()
      .exec();
    if (courses.length === 0) return [];

    const sections: any[] = await this.sectionModel
      .find({ courseId: { $in: courses.map((c) => c._id) } })
      .select('courseId title order lessons')
      .sort({ courseId: 1, order: 1 })
      .lean()
      .exec();

    const sectionsByCourse = new Map<string, any[]>();
    for (const s of sections) {
      const key = s.courseId.toString();
      const list = sectionsByCourse.get(key) ?? [];
      list.push(s);
      sectionsByCourse.set(key, list);
    }

    const perCourse: FeedItem[][] = courses.map((course) => {
      const feedCourse = this.toFeedCourse(course);
      const items: FeedItem[] = [];
      const courseSections = (sectionsByCourse.get(feedCourse.id) ?? [])
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      for (const section of courseSections) {
        const lessons = (section.lessons ?? [])
          .slice()
          .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
        for (const lesson of lessons) {
          const item = this.toFeedItem(lesson, section, feedCourse);
          if (item) items.push(item);
        }
      }
      return items;
    });

    // Round-robin: 1st lesson of every course, then the 2nd, ... so
    // consecutive videos come from different courses.
    const sequence: FeedItem[] = [];
    const rounds = Math.max(0, ...perCourse.map((l) => l.length));
    for (let r = 0; r < rounds; r++) {
      for (const list of perCourse) {
        if (r < list.length) sequence.push(list[r]);
      }
    }
    return sequence;
  }

  private toFeedCourse(course: any): FeedCourse {
    const instructor =
      course.instructorId && typeof course.instructorId === 'object' && course.instructorId.fullName !== undefined
        ? {
            id: course.instructorId._id?.toString() ?? '',
            fullName: course.instructorId.fullName ?? '',
            avatarUrl: course.instructorId.avatarUrl ?? '',
          }
        : null;
    return {
      id: course._id.toString(),
      title: course.title ?? '',
      thumbnailUrl: course.thumbnailUrl ?? '',
      blurHash: course.blurHash ?? '',
      categoryId: course.category ?? '',
      isEnrolled: false,
      instructor,
    };
  }

  /**
   * Playable video lessons only. HLS (Phase 5) wins; the raw MP4 is used only
   * for legacy lessons without a processing status (already fast-start). New
   * uploads ('uploaded' / 'processing' / 'failed', no HLS yet) stay out of
   * the feed until the pipeline marks them 'ready'.
   */
  private toFeedItem(lesson: any, section: any, course: FeedCourse): FeedItem | null {
    if (lesson.type !== 'video') return null;
    const video = lesson.video ?? {};
    const isLegacy = video.status === undefined || video.status === null;
    const videoUrl = video.hlsUrl || (isLegacy ? video.rawUrl : undefined);
    if (!videoUrl) return null;
    const lectureId = lesson._id?.toString() ?? '';
    return {
      id: `${course.id}_${lectureId}`,
      lectureId,
      sectionId: section._id?.toString() ?? '',
      title: lesson.title ?? '',
      description: lesson.description ?? '',
      sectionTitle: section.title ?? '',
      videoUrl,
      posterUrl: lesson.video?.thumbnailUrl || course.thumbnailUrl,
      blurHash: course.blurHash,
      durationSeconds: lesson.video?.durationSeconds ?? 0,
      views: lesson.views ?? 0,
      course,
    };
  }
}
