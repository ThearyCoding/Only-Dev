#!/usr/bin/env node
// Phase 1 of docs/video_fast_start_plan.md
//
// Re-encodes the seed lesson videos into phone-friendly, fast-start MP4s
// (H.264 ≤720p, AAC 96k, moov atom first), extracts a poster frame, verifies
// the result and uploads both to Cloudflare R2:
//
//   videos/<key>/fast.mp4   (Cache-Control: public, max-age=31536000, immutable)
//   videos/<key>/poster.jpg
//
// Usage (from only_dev_api/):
//   npm run videos:reencode                     # encode + upload (NODE_ENV=development)
//   npm run videos:reencode -- --dry-run        # encode + verify only, no upload
//   npm run videos:reencode -- --only sintel,oceans
//   NODE_ENV=uat npm run videos:reencode        # use .env.uat
//
// Requires ffmpeg + ffprobe on PATH (macOS: `brew install ffmpeg`) or set
// FFMPEG_PATH / FFPROBE_PATH. Afterwards set SEED_VIDEO_BASE_URL (= R2_PUBLIC_URL)
// and run `npm run seed` so lessons point at the new files.

import { execFileSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

// Source masters for the seed videos (keys match REAL_VIDEOS in src/seed/seed.data.ts).
export const SEED_VIDEO_SOURCES = {
  oceans: 'https://vjs.zencdn.net/v/oceans.mp4',
  sintel: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
  surf720p: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-720p.mp4',
  surf576p: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-576p.mp4',
  flower: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  friday: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
};

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1]?.split(',').map((s) => s.trim()) : null;

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';

function loadEnv() {
  const env = process.env.NODE_ENV || 'development';
  // Same precedence as AppModule: .env.<env>.local, .env.<env>, .env.local, .env
  // (process.loadEnvFile never overrides variables that are already set).
  for (const f of [`.env.${env}.local`, `.env.${env}`, '.env.local', '.env']) {
    if (existsSync(f)) process.loadEnvFile(f);
  }
  return env;
}

function requireTool(bin, name) {
  try {
    execFileSync(bin, ['-version'], { stdio: 'ignore' });
  } catch {
    console.error(`✖ ${name} not found (${bin}). Install it (macOS: brew install ffmpeg) or set ${name.toUpperCase()}_PATH.`);
    process.exit(1);
  }
}

async function download(url, dest) {
  if (existsSync(dest) && statSync(dest).size > 0) return; // reuse previous download
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`download failed ${res.status} ${url}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
}

function encode(input, output, poster) {
  execFileSync(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error', '-i', input,
    // ≤720p, never upscale, even dimensions; ≤30 fps; 2 s GOP
    '-vf', "scale=-2:'min(720,ih)'",
    '-r', '30', '-g', '60', '-keyint_min', '60', '-sc_threshold', '0',
    '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '23',
    '-maxrate', '2500k', '-bufsize', '5000k',
    '-c:a', 'aac', '-b:a', '96k', '-ar', '48000', '-ac', '2',
    '-movflags', '+faststart',
    output,
  ], { stdio: 'inherit' });
  execFileSync(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error', '-ss', '0.5', '-i', input,
    '-frames:v', '1', '-vf', "scale=-2:'min(640,ih)'", '-q:v', '4', poster,
  ], { stdio: 'inherit' });
}

/** Top-level MP4 atoms in file order (first few). */
function topLevelAtoms(file) {
  const buf = readFileSync(file);
  const atoms = [];
  let off = 0;
  while (off + 8 <= buf.length && atoms.length < 8) {
    let size = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    if (size === 1) size = Number(buf.readBigUInt64BE(off + 8));
    atoms.push(type);
    if (size < 8) break;
    off += size;
  }
  return atoms;
}

function probe(file) {
  const out = execFileSync(FFPROBE, [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,codec_name:format=duration',
    '-of', 'json', file,
  ]).toString();
  const j = JSON.parse(out);
  const s = j.streams?.[0] ?? {};
  return {
    width: s.width, height: s.height, codec: s.codec_name,
    durationSeconds: Math.round(Number(j.format?.duration ?? 0)),
  };
}

async function upload(s3, bucket, key, file, contentType) {
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: await readFile(file),
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  }));
}

async function main() {
  const env = loadEnv();
  requireTool(FFMPEG, 'ffmpeg');
  requireTool(FFPROBE, 'ffprobe');

  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL } = process.env;
  if (!dryRun && (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME)) {
    console.error(`✖ R2 credentials missing in .env.${env} / .env (or use --dry-run).`);
    process.exit(1);
  }
  const s3 = dryRun ? null : new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });

  const work = join(tmpdir(), 'only-dev-seed-videos');
  mkdirSync(work, { recursive: true });
  const keys = Object.keys(SEED_VIDEO_SOURCES).filter((k) => !only || only.includes(k));
  const results = [];

  for (const key of keys) {
    const src = SEED_VIDEO_SOURCES[key];
    const dir = join(work, key);
    mkdirSync(dir, { recursive: true });
    const input = join(dir, 'source.mp4');
    const output = join(dir, 'fast.mp4');
    const poster = join(dir, 'poster.jpg');

    console.log(`\n▶ ${key}  ${src}`);
    await download(src, input);
    encode(input, output, poster);

    const atoms = topLevelAtoms(output);
    const moov = atoms.indexOf('moov');
    const mdat = atoms.indexOf('mdat');
    if (moov < 0 || (mdat >= 0 && moov > mdat)) {
      throw new Error(`${key}: moov atom is not before mdat (${atoms.join(',')})`);
    }
    const info = probe(output);
    if (info.height > 720) throw new Error(`${key}: height ${info.height} > 720`);

    const before = statSync(input).size;
    const after = statSync(output).size;
    console.log(`  ✓ ${info.codec} ${info.width}x${info.height}, ${info.durationSeconds}s, ` +
      `${(before / 1e6).toFixed(1)} MB → ${(after / 1e6).toFixed(1)} MB, atoms: ${atoms.join(',')}`);

    if (!dryRun) {
      await upload(s3, R2_BUCKET_NAME, `videos/${key}/fast.mp4`, output, 'video/mp4');
      await upload(s3, R2_BUCKET_NAME, `videos/${key}/poster.jpg`, poster, 'image/jpeg');
      console.log(`  ↑ uploaded videos/${key}/fast.mp4 + poster.jpg`);
    }
    results.push({ key, ...info, sourceBytes: before, outputBytes: after });
  }

  console.log('\nSummary');
  console.table(results.map((r) => ({
    key: r.key, resolution: `${r.width}x${r.height}`, seconds: r.durationSeconds,
    'source MB': (r.sourceBytes / 1e6).toFixed(1), 'fast MB': (r.outputBytes / 1e6).toFixed(1),
  })));
  console.log(`Local files: ${work}`);
  if (!dryRun) {
    console.log(`\nNext: set SEED_VIDEO_BASE_URL=${R2_PUBLIC_URL ?? '<your R2 public URL>'} in .env.${env}, then run \`npm run seed\`.`);
  }
}

main().catch((e) => {
  console.error(`✖ ${e.message}`);
  process.exit(1);
});
