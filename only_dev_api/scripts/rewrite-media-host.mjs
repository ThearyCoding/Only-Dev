#!/usr/bin/env node
// Phase 2 of docs/video_fast_start_plan.md: move stored media URLs to a new
// host (e.g. r2.dev -> the CDN custom domain). Replaces only strings that
// START with --from, in every field of every document (lesson videos, HLS
// playlists, posters, course thumbnails, avatars, ...). Dry run by default.
//
//   npm run media:rewrite-host -- --from https://pub-xxx.r2.dev --to https://media.example.com
//   npm run media:rewrite-host -- --from ... --to ... --apply
//   NODE_ENV=uat npm run media:rewrite-host -- ...
//
// Afterwards set R2_PUBLIC_URL / SEED_VIDEO_BASE_URL to the new host and
// restart the API (StorageService maps public URLs back to R2 keys).
import { existsSync } from 'node:fs';
import mongoose from 'mongoose';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const apply = args.includes('--apply');
const strip = (u) => (u ?? '').replace(/\/+$/, '');
const from = strip(arg('--from'));
const to = strip(arg('--to'));
if (!/^https?:\/\/[^/]+/.test(from) || !/^https?:\/\/[^/]+/.test(to) || from === to) {
  console.error('Usage: --from <old base url> --to <new base url> [--apply]');
  process.exit(1);
}

const env = process.env.NODE_ENV || 'development';
for (const f of [`.env.${env}.local`, `.env.${env}`, '.env.local', '.env']) {
  if (existsSync(f)) process.loadEnvFile(f);
}
if (!process.env.MONGODB_URI) {
  console.error(`MONGODB_URI missing in .env.${env}`);
  process.exit(1);
}

/** Deep copy of [value] with every string under `from/` moved to `to/`. */
export function rewrite(value, counter) {
  if (typeof value === 'string') {
    if (value === from || value.startsWith(`${from}/`)) {
      counter.n++;
      return to + value.slice(from.length);
    }
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => rewrite(v, counter));
  if (value && typeof value === 'object' && value.constructor === Object) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = rewrite(v, counter);
    return out;
  }
  return value; // ObjectId, Date, Buffer, numbers, ...
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
console.log(`${apply ? 'APPLY' : 'DRY RUN'} on ${db.databaseName}: ${from} -> ${to}`);

let totalDocs = 0;
let totalStrings = 0;
for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
  if (name.startsWith('system.')) continue;
  const col = db.collection(name);
  let docs = 0;
  let strings = 0;
  const ops = [];
  for await (const doc of col.find({})) {
    const counter = { n: 0 };
    const { _id, ...rest } = doc;
    const next = rewrite(rest, counter);
    if (counter.n === 0) continue;
    docs++;
    strings += counter.n;
    ops.push({ replaceOne: { filter: { _id }, replacement: next } });
    if (apply && ops.length >= 500) await col.bulkWrite(ops.splice(0));
  }
  if (apply && ops.length) await col.bulkWrite(ops);
  if (docs) console.log(`  ${name}: ${docs} document(s), ${strings} URL(s)`);
  totalDocs += docs;
  totalStrings += strings;
}
console.log(`Total: ${totalDocs} document(s), ${totalStrings} URL(s)${apply ? ' rewritten' : ' would be rewritten (use --apply)'}`);
await mongoose.disconnect();

if (apply) {
  // Cached responses still contain the old URLs.
  try {
    const { Redis } = await import('ioredis');
    const redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT || 6379),
      password: process.env.REDIS_PASSWORD || undefined,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    await redis.connect();
    await redis.del('feed:sequence', 'screen:home');
    await redis.quit();
    console.log('Cleared Redis caches feed:sequence, screen:home');
  } catch {
    console.log('Redis not reachable: feed/home caches expire on their own (60 s / 5 min).');
  }
}
