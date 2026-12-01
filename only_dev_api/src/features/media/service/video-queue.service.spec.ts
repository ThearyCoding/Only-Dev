import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Subject } from 'rxjs';

const queueAdd = vi.fn().mockResolvedValue({ id: 'job' });
vi.mock('bullmq', () => ({
  Queue: vi.fn().mockImplementation(function (this: any) {
    this.add = queueAdd;
    this.close = vi.fn().mockResolvedValue(undefined);
  }),
}));

const { VideoQueueService, resolveDriver } = await import('./video-queue.service.js');

const config = (values: Record<string, string | undefined>) => ({
  get: vi.fn((key: string, def?: unknown) => values[key] ?? def),
});

describe('VideoQueueService', () => {
  let lessons: any;
  let processor: any;
  let courses: { lessonVideoAdded$: Subject<string> };

  beforeEach(() => {
    queueAdd.mockClear();
    lessons = {
      find: vi.fn().mockResolvedValue({
        lectureId: 'l1',
        courseId: 'c1',
        type: 'video',
        video: { rawUrl: 'https://cdn/raw.mp4', status: 'uploaded' },
      }),
      setStatus: vi.fn().mockResolvedValue(true),
    };
    processor = { process: vi.fn().mockResolvedValue({ status: 'ready' }) };
    courses = { lessonVideoAdded$: new Subject<string>() };
  });

  const create = (env: Record<string, string | undefined>) => {
    const s = new VideoQueueService(config(env) as any, lessons, processor, courses as any);
    s.inlineBackoffMs = [0, 0];
    s.onModuleInit();
    return s;
  };

  it('picks bullmq for uat/production and inline for local dev, unless overridden', () => {
    expect(resolveDriver(config({ NODE_ENV: 'production' }) as any)).toBe('bullmq');
    expect(resolveDriver(config({ NODE_ENV: 'uat' }) as any)).toBe('bullmq');
    expect(resolveDriver(config({ NODE_ENV: 'development' }) as any)).toBe('inline');
    expect(resolveDriver(config({ NODE_ENV: 'development', MEDIA_QUEUE_DRIVER: 'bullmq' }) as any)).toBe('bullmq');
  });

  it('bullmq: marks processing and adds a job with 3 attempts + exponential backoff', async () => {
    const s = create({ NODE_ENV: 'production' });
    const r = await s.enqueue('l1');

    expect(r).toMatchObject({ lectureId: 'l1', status: 'queued', driver: 'bullmq' });
    expect(lessons.setStatus).toHaveBeenCalledWith('l1', 'processing');
    expect(queueAdd).toHaveBeenCalledWith(
      'process',
      { lectureId: 'l1', sourceUrl: 'https://cdn/raw.mp4', keepLive: false },
      expect.objectContaining({ attempts: 3, backoff: { type: 'exponential', delay: 30_000 } }),
    );
    expect(processor.process).not.toHaveBeenCalled();
  });

  it('legacy lessons (no status) stay live: no status change, keepLive job', async () => {
    lessons.find.mockResolvedValue({ lectureId: 'l1', type: 'video', video: { rawUrl: 'https://cdn/raw.mp4' } });
    const s = create({ NODE_ENV: 'production' });
    await s.enqueue('l1');
    expect(lessons.setStatus).not.toHaveBeenCalled();
    expect(queueAdd.mock.calls[0][1].keepLive).toBe(true);
  });

  it('inline: retries a failing job up to 3 attempts', async () => {
    processor.process
      .mockRejectedValueOnce(new Error('net'))
      .mockRejectedValueOnce(new Error('net'))
      .mockResolvedValueOnce({ status: 'ready' });
    const s = create({ NODE_ENV: 'development' });

    const r = await s.enqueue('l1');
    expect(r.driver).toBe('inline');
    await s.drain();

    expect(processor.process.mock.calls.map((c: any[]) => c[1])).toEqual([
      { attempt: 1, maxAttempts: 3 },
      { attempt: 2, maxAttempts: 3 },
      { attempt: 3, maxAttempts: 3 },
    ]);
  });

  it('inline: gives up after the final attempt without throwing', async () => {
    processor.process.mockRejectedValue(new Error('broken'));
    const s = create({ NODE_ENV: 'development' });
    await s.enqueue('l1');
    await expect(s.drain()).resolves.toBeUndefined();
    expect(processor.process).toHaveBeenCalledTimes(3);
  });

  it('inline: runs jobs one at a time', async () => {
    let running = 0;
    let maxRunning = 0;
    processor.process.mockImplementation(async () => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
      return { status: 'ready' };
    });
    const s = create({ NODE_ENV: 'development' });
    await Promise.all([s.enqueue('l1'), s.enqueue('l1'), s.enqueue('l1')]);
    await s.drain();
    expect(processor.process).toHaveBeenCalledTimes(3);
    expect(maxRunning).toBe(1);
  });

  it('rejects unknown lessons and lessons without an upload', async () => {
    const s = create({ NODE_ENV: 'development' });
    lessons.find.mockResolvedValueOnce(null);
    await expect(s.enqueue('nope')).rejects.toBeInstanceOf(NotFoundException);
    lessons.find.mockResolvedValueOnce({ lectureId: 'l2', type: 'article', video: {} });
    await expect(s.enqueue('l2')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('auto-queues new lessons announced by CoursesService', async () => {
    const s = create({ NODE_ENV: 'development' });
    courses.lessonVideoAdded$.next('l1');
    await vi.waitFor(() => expect(processor.process).toHaveBeenCalled());
    await s.drain();
    await s.onModuleDestroy();
  });
});
