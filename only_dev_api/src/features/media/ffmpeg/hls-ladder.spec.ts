import { describe, it, expect } from 'vitest';
import {
  buildHlsArgs,
  buildPosterArgs,
  contentTypeFor,
  parseProbe,
  scaleFor,
  selectRungs,
} from './hls-ladder.js';

const argAfter = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

describe('selectRungs', () => {
  it('uses the full 360/540/720 ladder for 720p and above, never more', () => {
    expect(selectRungs(720).map((r) => r.height)).toEqual([360, 540, 720]);
    expect(selectRungs(1080).map((r) => r.height)).toEqual([360, 540, 720]);
  });

  it('never upscales and keeps a clearly higher source size as its own rung', () => {
    expect(selectRungs(480)).toEqual([
      { height: 360, videoKbps: 500 },
      { height: 480, videoKbps: 1000 },
    ]);
    // 400 is < 20 % above 360: not worth an extra rung.
    expect(selectRungs(400).map((r) => r.height)).toEqual([360]);
  });

  it('gives a tiny source one rung at its own (even) size', () => {
    expect(selectRungs(241)).toEqual([{ height: 240, videoKbps: 500 }]);
  });
});

describe('scaleFor', () => {
  it('sizes the short side for landscape and portrait video', () => {
    expect(scaleFor({ width: 1920, height: 1080 }, 720)).toBe('scale=-2:720');
    expect(scaleFor({ width: 1080, height: 1920 }, 720)).toBe('scale=720:-2');
  });
});

describe('buildHlsArgs', () => {
  const src = { width: 1280, height: 720, durationSeconds: 60, hasAudio: true };

  it('builds a 3-rung fMP4 HLS ladder with 2 s keyframe-aligned segments', () => {
    const args = buildHlsArgs('/in.mp4', '/out', src);
    expect(argAfter(args, '-i')).toBe('/in.mp4');
    expect(argAfter(args, '-filter_complex')).toBe(
      '[0:v]split=3[s0][s1][s2];[s0]scale=-2:360[v0];[s1]scale=-2:540[v1];[s2]scale=-2:720[v2]',
    );
    expect(argAfter(args, '-var_stream_map')).toBe('v:0,a:0 v:1,a:1 v:2,a:2');
    expect(argAfter(args, '-b:v:0')).toBe('500k');
    expect(argAfter(args, '-maxrate:v:2')).toBe('2200k');
    expect(argAfter(args, '-bufsize:v:1')).toBe('2000k');
    expect(argAfter(args, '-force_key_frames')).toBe('expr:gte(t,n_forced*2)');
    expect(argAfter(args, '-hls_time')).toBe('2');
    expect(argAfter(args, '-hls_segment_type')).toBe('fmp4');
    expect(argAfter(args, '-hls_playlist_type')).toBe('vod');
    expect(argAfter(args, '-master_pl_name')).toBe('master.m3u8');
    expect(argAfter(args, '-hls_segment_filename')).toBe('/out/v%v/seg_%03d.m4s');
    expect(args.at(-1)).toBe('/out/v%v/index.m3u8');
    expect(args.filter((a) => a === '0:a:0')).toHaveLength(3);
  });

  it('omits audio mapping for silent video and handles a single rung', () => {
    const args = buildHlsArgs('/in.mp4', '/out', { width: 320, height: 240, durationSeconds: 5, hasAudio: false });
    expect(argAfter(args, '-filter_complex')).toBe('[0:v]null[s0];[s0]scale=-2:240[v0]');
    expect(argAfter(args, '-var_stream_map')).toBe('v:0');
    expect(args).not.toContain('0:a:0');
    expect(args).not.toContain('-c:a');
  });
});

describe('probe / poster / content types', () => {
  it('parses ffprobe JSON', () => {
    const json = JSON.stringify({
      streams: [
        { codec_type: 'video', width: 1920, height: 1080 },
        { codec_type: 'audio' },
      ],
      format: { duration: '61.6' },
    });
    expect(parseProbe(json)).toEqual({ width: 1920, height: 1080, durationSeconds: 62, hasAudio: true });
    expect(() => parseProbe(JSON.stringify({ streams: [{ codec_type: 'audio' }] }))).toThrow(/No video/);
  });

  it('extracts the poster at 0.5 s', () => {
    const args = buildPosterArgs('/in.mp4', '/out/poster.jpg');
    expect(argAfter(args, '-ss')).toBe('0.5');
    expect(argAfter(args, '-frames:v')).toBe('1');
    expect(args.at(-1)).toBe('/out/poster.jpg');
  });

  it('maps HLS file types', () => {
    expect(contentTypeFor('master.m3u8')).toBe('application/vnd.apple.mpegurl');
    expect(contentTypeFor('v0/seg_001.m4s')).toBe('video/iso.segment');
    expect(contentTypeFor('v0/init.mp4')).toBe('video/mp4');
    expect(contentTypeFor('v1/init_1.mp4')).toBe('video/mp4'); // ffmpeg names per-variant init files init_<n>.mp4
    expect(contentTypeFor('poster.jpg')).toBe('image/jpeg');
    expect(contentTypeFor('x.bin')).toBe('application/octet-stream');
  });
});
