import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Section, SectionDocument } from '../../courses/schemas/section.schema.js';

export interface LessonVideoRef {
  lectureId: string;
  courseId: string;
  type: string;
  video: {
    rawUrl?: string;
    hlsUrl?: string;
    status?: 'uploaded' | 'processing' | 'ready' | 'failed';
    durationSeconds?: number;
    thumbnailUrl?: string;
    errorMessage?: string;
    processedAt?: Date;
  };
}

/** Reads / updates the `video` of a lesson embedded in its section. */
@Injectable()
export class LessonVideoRepository {
  constructor(@InjectModel(Section.name) private readonly sectionModel: Model<SectionDocument>) {}

  async find(lectureId: string): Promise<LessonVideoRef | null> {
    if (!mongoose.isValidObjectId(lectureId)) return null;
    const section: any = await this.sectionModel
      .findOne({ 'lessons._id': new mongoose.Types.ObjectId(lectureId) }, { courseId: 1, 'lessons.$': 1 })
      .lean()
      .exec();
    const lesson = section?.lessons?.[0];
    if (!lesson) return null;
    return {
      lectureId,
      courseId: section.courseId.toString(),
      type: lesson.type,
      video: lesson.video ?? {},
    };
  }

  /** All video lessons with an upload; [onlyMissingHls] skips converted ones. */
  async findVideoLessonIds(onlyMissingHls: boolean): Promise<string[]> {
    const sections: any[] = await this.sectionModel
      .find({ 'lessons.type': 'video' }, { lessons: 1 })
      .lean()
      .exec();
    const ids: string[] = [];
    for (const s of sections) {
      for (const l of s.lessons ?? []) {
        if (l.type !== 'video' || !l.video?.rawUrl) continue;
        if (onlyMissingHls && l.video?.hlsUrl) continue;
        ids.push(l._id.toString());
      }
    }
    return ids;
  }

  /**
   * Converted lessons (`lectureId` + current `hlsUrl`), optionally only those
   * processed since [since].
   */
  async findProcessed(since?: Date): Promise<{ lectureId: string; hlsUrl: string }[]> {
    const filter: Record<string, unknown> = { 'lessons.video.hlsUrl': { $exists: true, $ne: '' } };
    if (since) filter['lessons.video.processedAt'] = { $gte: since };
    const sections: any[] = await this.sectionModel.find(filter, { lessons: 1 }).lean().exec();
    const out: { lectureId: string; hlsUrl: string }[] = [];
    for (const s of sections) {
      for (const l of s.lessons ?? []) {
        if (!l.video?.hlsUrl) continue;
        if (since && !(l.video.processedAt && new Date(l.video.processedAt) >= since)) continue;
        out.push({ lectureId: l._id.toString(), hlsUrl: l.video.hlsUrl });
      }
    }
    return out;
  }

  async setStatus(lectureId: string, status: 'uploaded' | 'processing' | 'ready' | 'failed'): Promise<boolean> {
    return this.update(lectureId, { 'video.status': status }, ['video.errorMessage']);
  }

  async markReady(
    lectureId: string,
    result: { hlsUrl: string; thumbnailUrl: string; durationSeconds: number },
  ): Promise<boolean> {
    return this.update(
      lectureId,
      {
        'video.hlsUrl': result.hlsUrl,
        'video.thumbnailUrl': result.thumbnailUrl,
        'video.durationSeconds': result.durationSeconds,
        'video.status': 'ready',
        'video.processedAt': new Date(),
      },
      ['video.errorMessage'],
    );
  }

  /** [keepStatus]: legacy lessons keep their (unset) status and stay live. */
  async markFailed(lectureId: string, errorMessage: string, keepStatus: boolean): Promise<boolean> {
    return this.update(lectureId, {
      ...(keepStatus ? {} : { 'video.status': 'failed' }),
      'video.errorMessage': errorMessage.slice(0, 500),
    });
  }

  private async update(lectureId: string, set: Record<string, unknown>, unset: string[] = []): Promise<boolean> {
    if (!mongoose.isValidObjectId(lectureId)) return false;
    const prefixed = (path: string) => `lessons.$.${path}`;
    const res = await this.sectionModel
      .updateOne(
        { 'lessons._id': new mongoose.Types.ObjectId(lectureId) },
        {
          $set: Object.fromEntries(Object.entries(set).map(([k, v]) => [prefixed(k), v])),
          ...(unset.length ? { $unset: Object.fromEntries(unset.map((k) => [prefixed(k), ''])) } : {}),
        },
      )
      .exec();
    return res.matchedCount > 0;
  }
}
