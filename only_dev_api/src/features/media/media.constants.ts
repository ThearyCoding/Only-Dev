export const VIDEO_PROCESSING_QUEUE = 'video-processing';

/** Payload of one HLS processing job. */
export interface VideoJobData {
  lectureId: string;
  /** Original upload (`video.rawUrl`). */
  sourceUrl: string;
  /**
   * Legacy lesson that is already live with a fast-start MP4: keep it
   * playable/in the feed while converting and never mark it 'failed'.
   */
  keepLive: boolean;
}

export interface VideoJobAttempt {
  /** 1-based. */
  attempt: number;
  maxAttempts: number;
}

export const VIDEO_JOB_ATTEMPTS = 3;
/** BullMQ exponential backoff base: 30 s, 60 s. */
export const VIDEO_JOB_BACKOFF_MS = 30_000;
