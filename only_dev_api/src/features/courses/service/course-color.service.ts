import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import sharp from 'sharp';
import { Course, CourseDocument } from '../schemas/course.schema.js';
import { RedisService } from '../../../common/redis/redis.service.js';

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 10_000;

/** `#rrggbb` for an `{ r, g, b }` triple. */
export function toHex({ r, g, b }: { r: number; g: number; b: number }): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

/**
 * Computes a course thumbnail's dominant color once on the server, so the
 * app no longer downloads and analyzes the full image (palette_generator).
 * Stored as `dominantColor` (`dominant_color` in API responses).
 */
@Injectable()
export class CourseColorService {
  private readonly logger = new Logger(CourseColorService.name);

  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly redisService: RedisService,
  ) {}

  /** Dominant color of the image at [url] as `#rrggbb`. */
  async dominantColorOf(url: string): Promise<string> {
    const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`image download failed: HTTP ${res.status}`);
    const length = Number(res.headers.get('content-length') ?? 0);
    if (length > MAX_IMAGE_BYTES) throw new Error(`image too large: ${length} bytes`);
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > MAX_IMAGE_BYTES) throw new Error(`image too large: ${buffer.length} bytes`);

    // Downscale first: dominant color does not need full resolution.
    const { dominant } = await sharp(buffer)
      .resize(64, 64, { fit: 'inside' })
      .removeAlpha()
      .stats();
    return toHex(dominant);
  }

  /** Computes and stores the color for one course; never throws. */
  async refresh(courseId: string): Promise<string | null> {
    try {
      const course = await this.courseModel.findById(courseId).select('thumbnailUrl').lean();
      if (!course?.thumbnailUrl) return null;
      const color = await this.dominantColorOf(course.thumbnailUrl);
      await this.courseModel.updateOne({ _id: courseId }, { $set: { dominantColor: color } });
      await this.redisService.delByPattern('catalog:courses:*');
      return color;
    } catch (e: any) {
      this.logger.warn(`dominant color for course ${courseId} failed: ${e.message}`);
      return null;
    }
  }

  /** Fire-and-forget variant for request handlers. */
  refreshInBackground(courseId: string): void {
    void this.refresh(courseId);
  }
}
