import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildProbeArgs, parseProbe, SourceInfo } from '../ffmpeg/hls-ladder.js';

const run = promisify(execFile);

/** Thin wrapper around the ffmpeg / ffprobe binaries (FFMPEG_PATH / FFPROBE_PATH). */
@Injectable()
export class FfmpegRunner {
  constructor(private readonly config: ConfigService) {}

  private get ffmpeg(): string {
    return this.config.get<string>('FFMPEG_PATH') || 'ffmpeg';
  }

  private get ffprobe(): string {
    return this.config.get<string>('FFPROBE_PATH') || 'ffprobe';
  }

  async probe(input: string): Promise<SourceInfo> {
    const { stdout } = await run(this.ffprobe, buildProbeArgs(input), { maxBuffer: 10 * 1024 * 1024 });
    return parseProbe(stdout);
  }

  async ffmpegRun(args: string[]): Promise<void> {
    try {
      await run(this.ffmpeg, args, { maxBuffer: 10 * 1024 * 1024 });
    } catch (err: any) {
      const detail = String(err?.stderr ?? '').trim().split('\n').slice(-3).join(' | ');
      throw new Error(`ffmpeg failed: ${detail || err?.message || err}`);
    }
  }
}
