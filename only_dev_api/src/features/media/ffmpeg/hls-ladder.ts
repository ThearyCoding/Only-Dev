// Pure FFmpeg argument builders for the HLS pipeline (Phase 5 of
// docs/video_fast_start_plan.md). Kept side-effect free so they are unit tested.

export interface HlsRung {
  /** Short side in px (the height of landscape video, the width of portrait). */
  height: number;
  /** Target video bitrate in kbit/s. */
  videoKbps: number;
}

/** 360p / 540p / 720p, H.264. The first rung is what players start with. */
export const HLS_LADDER: readonly HlsRung[] = [
  { height: 360, videoKbps: 500 },
  { height: 540, videoKbps: 1000 },
  { height: 720, videoKbps: 2000 },
];

export const HLS_SEGMENT_SECONDS = 2;
export const HLS_AUDIO_KBPS = 96;

export interface SourceInfo {
  width: number;
  height: number;
  durationSeconds: number;
  hasAudio: boolean;
}

/**
 * Rungs for a source whose short side is [shortSide] px. Never upscales. A
 * source clearly between two rungs (≥ 20 % above the top fitting one, e.g.
 * 480p) also gets a rung at its own size so its best quality is kept; a tiny
 * source gets a single rung at its own size.
 */
export function selectRungs(shortSide: number, ladder: readonly HlsRung[] = HLS_LADDER): HlsRung[] {
  const even = Math.max(2, shortSide - (shortSide % 2));
  const fitting = ladder.filter((r) => r.height <= shortSide);
  const next = ladder.find((r) => r.height > shortSide);
  if (fitting.length === 0) {
    return [{ height: even, videoKbps: ladder[0]?.videoKbps ?? 500 }];
  }
  if (next && even >= fitting[fitting.length - 1].height * 1.2) {
    return [...fitting, { height: even, videoKbps: next.videoKbps }];
  }
  return fitting;
}

/** Scale filter keeping the aspect ratio, sizing the short side to [size]. */
export function scaleFor(source: Pick<SourceInfo, 'width' | 'height'>, size: number): string {
  return source.width < source.height ? `scale=${size}:-2` : `scale=-2:${size}`;
}

/**
 * Adaptive HLS with fMP4 (CMAF) segments, 2 s keyframe-aligned segments.
 * Output layout under [outDir]:
 *   master.m3u8, v0/index.m3u8, v0/init.mp4 (init_<n>.mp4 with several rungs), v0/seg_000.m4s, v1/…
 */
export function buildHlsArgs(input: string, outDir: string, source: SourceInfo): string[] {
  const rungs = selectRungs(Math.min(source.width, source.height));
  const n = rungs.length;
  const split = n === 1 ? '[0:v]null[s0]' : `[0:v]split=${n}${rungs.map((_, i) => `[s${i}]`).join('')}`;
  const scales = rungs.map((r, i) => `[s${i}]${scaleFor(source, r.height)}[v${i}]`);
  const filter = [split, ...scales].join(';');

  const maps: string[] = [];
  const rates: string[] = [];
  rungs.forEach((r, i) => {
    maps.push('-map', `[v${i}]`);
    if (source.hasAudio) maps.push('-map', '0:a:0');
    rates.push(
      `-b:v:${i}`, `${r.videoKbps}k`,
      `-maxrate:v:${i}`, `${Math.round(r.videoKbps * 1.1)}k`,
      `-bufsize:v:${i}`, `${r.videoKbps * 2}k`,
    );
  });
  const streamMap = rungs.map((_, i) => (source.hasAudio ? `v:${i},a:${i}` : `v:${i}`)).join(' ');

  return [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', input,
    '-filter_complex', filter,
    ...maps,
    '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-fpsmax', '30',
    // Time-based keyframes so every segment starts with one, whatever the fps.
    '-force_key_frames', `expr:gte(t,n_forced*${HLS_SEGMENT_SECONDS})`,
    '-sc_threshold', '0',
    ...rates,
    ...(source.hasAudio ? ['-c:a', 'aac', '-b:a', `${HLS_AUDIO_KBPS}k`, '-ar', '48000', '-ac', '2'] : []),
    '-f', 'hls',
    '-hls_time', String(HLS_SEGMENT_SECONDS),
    '-hls_playlist_type', 'vod',
    '-hls_flags', 'independent_segments',
    '-hls_segment_type', 'fmp4',
    '-hls_fmp4_init_filename', 'init.mp4',
    '-hls_segment_filename', `${outDir}/v%v/seg_%03d.m4s`,
    '-master_pl_name', 'master.m3u8',
    '-var_stream_map', streamMap,
    `${outDir}/v%v/index.m3u8`,
  ];
}

/** Poster = a frame at 0.5 s, ≤ 640 px high (same as the Phase 1 posters). */
export function buildPosterArgs(input: string, output: string): string[] {
  return [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-ss', '0.5', '-i', input,
    // ≤ 640 px on the short side, never upscaled.
    '-frames:v', '1', '-vf', "scale='if(lt(iw,ih),min(640,iw),-2)':'if(lt(iw,ih),-2,min(640,ih))'", '-q:v', '4',
    output,
  ];
}

export function buildProbeArgs(input: string): string[] {
  return [
    '-v', 'error',
    '-show_entries', 'stream=codec_type,width,height:format=duration',
    '-of', 'json',
    input,
  ];
}

/** Parses `ffprobe` JSON from [buildProbeArgs]. */
export function parseProbe(json: string): SourceInfo {
  const data = JSON.parse(json) as {
    streams?: { codec_type?: string; width?: number; height?: number }[];
    format?: { duration?: string };
  };
  const streams = data.streams ?? [];
  const video = streams.find((s) => s.codec_type === 'video');
  if (!video?.height || !video.width) throw new Error('No video stream found');
  return {
    width: video.width,
    height: video.height,
    durationSeconds: Math.round(Number(data.format?.duration ?? 0)) || 0,
    hasAudio: streams.some((s) => s.codec_type === 'audio'),
  };
}

const CONTENT_TYPES: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.m4s': 'video/iso.segment',
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
};

export function contentTypeFor(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return CONTENT_TYPES[dot >= 0 ? fileName.slice(dot).toLowerCase() : ''] ?? 'application/octet-stream';
}
