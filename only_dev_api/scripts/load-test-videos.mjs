#!/usr/bin/env node
// Load-test data for the feed / HLS pipeline (docs/video_fast_start_plan.md).
//
// Downloads freely licensed short videos (Pixabay by default, or Pexels),
// uploads each one through the API exactly like an instructor would
// (presigned R2 PUT),
// and adds it as a lesson to "[Load test] …" courses (tag `load-test`). New
// lessons are converted to HLS automatically and appear in the feed once
// ready.
//
//   npm run videos:load-test                       # 150 videos from Pixabay
//   npm run videos:load-test -- --count 200 --per-course 40
//   npm run videos:load-test -- --source pexels    # needs PEXELS_API_KEY
//   npm run videos:load-test -- --dry-run          # search only
//   npm run videos:load-test -- --count 50 --exclude-file ids.txt --course-start 6
//        # add more without repeating clips (ids.txt: one source video id per line)
//   npm run videos:load-test -- --cleanup          # delete courses + R2 files
//
// Needs in .env.<NODE_ENV>: PIXABAY_API_KEY (free, shown on
// https://pixabay.com/api/docs/ when logged in) or PEXELS_API_KEY,
// the API running (LOAD_TEST_API_URL, default http://localhost:4000/api/v1),
// an instructor/admin login (LOAD_TEST_EMAIL / LOAD_TEST_PASSWORD, default the
// seeded admin) and, for --cleanup, MONGODB_URI + R2_* like the API.
//
// Pixabay / Pexels licenses: free to use, no attribution required — the
// creator and source page are stored in each lesson's description anyway.
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : d;
};

const env = process.env.NODE_ENV || 'development';
for (const f of [`.env.${env}.local`, `.env.${env}`, '.env.local', '.env']) {
  if (existsSync(f)) process.loadEnvFile(f);
}

const API = (process.env.LOAD_TEST_API_URL || 'http://localhost:4000/api/v1').replace(/\/+$/, '');
const EMAIL = process.env.LOAD_TEST_EMAIL || 'admin@onlydev.com';
const PASSWORD = process.env.LOAD_TEST_PASSWORD || 'password123';
const TAG = 'load-test';
const TITLE_PREFIX = '[Load test]';

const COUNT = Number(opt('--count', 150));
const COURSE_START = Number(opt('--course-start', 1));
const EXCLUDE = new Set(
  opt('--exclude-file')
    ? readFileSync(opt('--exclude-file'), 'utf8').split(/\s+/).filter(Boolean).map(Number)
    : [],
);
const PER_COURSE = Number(opt('--per-course', 30));
const MAX_SECONDS = Number(opt('--max-seconds', 45));
const MIN_SECONDS = 5;
const BUDGET_MB = Number(opt('--budget-mb', 3000));
const CONCURRENCY = 3;
const SOURCE = opt('--source', 'pixabay');
if (!['pixabay', 'pexels'].includes(SOURCE)) {
  console.error('--source must be pixabay or pexels');
  process.exit(1);
}

// Varied topics so the feed does not look like one video repeated.
const QUERIES = [
  'coding', 'laptop', 'technology', 'city', 'nature', 'ocean', 'people working',
  'cooking', 'sports', 'animals', 'travel', 'music', 'art', 'science', 'night',
  'rain', 'mountains', 'street', 'coffee', 'dance',
];

// ---------------------------------------------------------------- helpers

async function api(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(`${method} ${path} -> ${res.status} ${json.error ?? json.message ?? ''}`);
  }
  return json.data;
}

const idOf = (doc) => String(doc?._id ?? doc?.id ?? '');

async function login() {
  const data = await api('POST', '/auth/login', { email: EMAIL, password: PASSWORD });
  if (!data?.access_token) throw new Error('Login returned no access_token');
  return data.access_token;
}

// A picked video, whatever the source:
//   { source, id, duration, author, pageUrl, image, query,
//     file: { link, width, height, size? } }

/** Pexels: portrait MP4 rendition closest to 720×1280 (never above 1920 px). */
export function pickPexelsFile(video) {
  const files = (video.video_files ?? []).filter(
    (f) => f.file_type === 'video/mp4' && f.height > f.width && f.height <= 1920 && f.link,
  );
  files.sort((a, b) => Math.abs(a.height - 1280) - Math.abs(b.height - 1280));
  return files[0] ?? null;
}

/** Pixabay: rendition whose short side is closest to 720 px (no 4K). */
export function pickPixabayFile(hit) {
  const files = Object.values(hit.videos ?? {}).filter(
    (f) => f?.url && f.width > 0 && f.height > 0 && Math.max(f.width, f.height) <= 1920,
  );
  const shortSide = (f) => Math.min(f.width, f.height);
  files.sort((a, b) => Math.abs(shortSide(a) - 720) - Math.abs(shortSide(b) - 720));
  const f = files[0];
  return f ? { link: f.url, width: f.width, height: f.height, size: f.size, thumbnail: f.thumbnail } : null;
}

async function searchPexels(key, want) {
  const picked = new Map();
  for (let round = 1; picked.size < want && round <= 5; round++) {
    for (const q of QUERIES) {
      if (picked.size >= want) break;
      const url =
        `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}` +
        `&orientation=portrait&per_page=40&page=${round}`;
      const res = await fetch(url, { headers: { Authorization: key } });
      if (res.status === 429) throw new Error('Pexels rate limit reached (200 requests/hour); try again later');
      if (!res.ok) throw new Error(`Pexels search failed: ${res.status}`);
      const json = await res.json();
      for (const v of json.videos ?? []) {
        if (picked.size >= want) break;
        if (picked.has(v.id) || EXCLUDE.has(v.id) || v.duration < MIN_SECONDS || v.duration > MAX_SECONDS) continue;
        const file = pickPexelsFile(v);
        if (!file) continue;
        picked.set(v.id, {
          source: 'pexels', id: v.id, duration: v.duration, author: v.user?.name ?? 'Unknown',
          pageUrl: v.url, image: v.image, query: q, file,
        });
      }
    }
  }
  return [...picked.values()];
}

/**
 * Pixabay has no orientation filter for videos (most clips are landscape):
 * portrait clips are taken first, landscape ones fill up the rest.
 */
async function searchPixabay(key, want) {
  const portrait = new Map();
  const landscape = new Map();
  const enough = () => portrait.size >= want || portrait.size + landscape.size >= want * 2;
  for (let page = 1; !enough() && page <= 3; page++) {
    for (const q of QUERIES) {
      if (enough()) break;
      const url =
        `https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}` +
        `&q=${encodeURIComponent(q)}&safesearch=true&per_page=50&page=${page}`;
      const res = await fetch(url);
      if (res.status === 429) throw new Error('Pixabay rate limit reached (100 requests/minute); try again shortly');
      if (res.status === 400 && page > 1) continue; // past the last page of this query
      if (!res.ok) throw new Error(`Pixabay search failed: ${res.status} ${(await res.text()).slice(0, 120)}`);
      const json = await res.json();
      for (const h of json.hits ?? []) {
        if (portrait.has(h.id) || landscape.has(h.id) || EXCLUDE.has(h.id)) continue;
        if (h.duration < MIN_SECONDS || h.duration > MAX_SECONDS) continue;
        const file = pickPixabayFile(h);
        if (!file) continue;
        const item = {
          source: 'pixabay', id: h.id, duration: h.duration, author: h.user ?? 'Unknown',
          pageUrl: h.pageURL, image: file.thumbnail ?? h.videos?.medium?.thumbnail ?? '', query: q, file,
        };
        (file.height > file.width ? portrait : landscape).set(h.id, item);
      }
    }
  }
  return [...portrait.values(), ...landscape.values()].slice(0, want);
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`download ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
  return statSync(dest).size;
}

async function uploadViaApi(token, file, name) {
  const size = statSync(file).size;
  const presign = await api(
    'POST',
    '/storage/presign',
    { fileName: name, contentType: 'video/mp4', folder: 'videos', fileSizeBytes: size },
    token,
  );
  const res = await fetch(presign.upload_url, {
    method: 'PUT',
    headers: { 'content-type': 'video/mp4', 'content-length': String(size) },
    body: createReadStream(file),
    duplex: 'half',
  });
  if (!res.ok) throw new Error(`R2 PUT ${res.status}`);
  return presign.public_url;
}

async function mapLimit(items, limit, fn) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        await fn(items[i], i);
      }
    }),
  );
}

// ---------------------------------------------------------------- load

async function load() {
  const keyName = SOURCE === 'pixabay' ? 'PIXABAY_API_KEY' : 'PEXELS_API_KEY';
  const key = process.env[keyName];
  if (!key) {
    const where = SOURCE === 'pixabay' ? 'https://pixabay.com/api/docs/' : 'https://www.pexels.com/api/';
    console.error(`✖ ${keyName} missing in .env.${env} (free key: ${where})`);
    process.exit(1);
  }

  console.log(`Searching ${SOURCE} for ${COUNT} videos (${MIN_SECONDS}–${MAX_SECONDS} s)…`);
  const picks = SOURCE === 'pixabay' ? await searchPixabay(key, COUNT) : await searchPexels(key, COUNT);
  const portraitCount = picks.filter((p) => p.file.height > p.file.width).length;
  const estMb = picks.reduce((s, p) => s + (p.file.size ?? 0), 0) / 1e6;
  console.log(
    `Found ${picks.length} videos (${portraitCount} portrait)${estMb ? `, ~${estMb.toFixed(0)} MB` : ''}.`,
  );
  if (flag('--dry-run')) {
    for (const p of picks.slice(0, 10)) {
      console.log(`  ${p.id} ${p.duration}s ${p.file.width}x${p.file.height} "${p.query}" by ${p.author}`);
    }
    return;
  }

  const token = await login();
  const work = join(tmpdir(), 'only-dev-load-test');
  mkdirSync(work, { recursive: true });

  // Courses with one section each, created up front and published (new
  // lessons still only reach the feed once their HLS is ready).
  const courseCount = Math.ceil(picks.length / PER_COURSE);
  const sections = [];
  for (let c = 0; c < courseCount; c++) {
    const first = picks[c * PER_COURSE];
    const course = await api(
      'POST',
      '/courses',
      {
        title: `${TITLE_PREFIX} Feed videos ${COURSE_START + c}`,
        description: `Auto-generated load-test data (${SOURCE} videos). Remove with \`npm run videos:load-test -- --cleanup\`.`,
        shortDescription: 'Load-test data',
        thumbnailUrl: first?.image || 'https://placehold.co/640x360.jpg',
        category: 'load-test',
        level: 'all_levels',
        price: 0,
        tags: [TAG],
      },
      token,
    );
    const courseId = idOf(course);
    const section = await api('POST', `/courses/${courseId}/sections`, { title: 'Clips', order: 0 }, token);
    await api('PATCH', `/courses/${courseId}/publish`, undefined, token);
    sections.push({ courseId, sectionId: idOf(section) });
    console.log(`  course ${c + 1}/${courseCount}: ${courseId}`);
  }

  let usedBytes = 0;
  let done = 0;
  let failed = 0;
  const budget = BUDGET_MB * 1e6;
  // Lessons are appended per section in order, so keep one writer per section.
  const queues = sections.map(() => Promise.resolve());

  await mapLimit(picks, CONCURRENCY, async (p, i) => {
    if (usedBytes >= budget) return;
    const target = sections[Math.floor(i / PER_COURSE)];
    const name = `${p.source}-${p.id}.mp4`;
    const file = join(work, name);
    try {
      const size = await download(p.file.link, file);
      if (usedBytes + size > budget) {
        console.log(`  skip ${p.id}: storage budget (${BUDGET_MB} MB) reached`);
        return;
      }
      usedBytes += size;
      const publicUrl = await uploadViaApi(token, file, name);
      const sourceName = p.source === 'pixabay' ? 'Pixabay' : 'Pexels';
      const lesson = {
        title: `${p.query[0].toUpperCase()}${p.query.slice(1)} #${p.id}`,
        type: 'video',
        isFreePreview: true,
        description: `Video by ${p.author} on ${sourceName}: ${p.pageUrl}`,
        video: {
          source: 'r2',
          rawUrl: publicUrl,
          durationSeconds: p.duration,
          ...(p.image ? { thumbnailUrl: p.image } : {}),
        },
      };
      const q = sections.indexOf(target);
      // One failed lesson must not fail every later lesson of that course.
      const job = queues[q]
        .catch(() => {})
        .then(() => api('POST', `/courses/sections/${target.sectionId}/lessons`, lesson, token));
      queues[q] = job;
      await job;
      done++;
      console.log(`  ✓ ${done}/${picks.length} ${p.id} ${(size / 1e6).toFixed(1)} MB ${p.file.width}x${p.file.height}`);
    } catch (e) {
      failed++;
      console.log(`  ✖ ${p.id}: ${e.message}`);
    } finally {
      if (existsSync(file)) unlinkSync(file);
    }
  });

  console.log(
    `\nUploaded ${done} video(s) (${(usedBytes / 1e6).toFixed(0)} MB) into ${sections.length} course(s); ${failed} failed.`,
  );
  console.log('HLS conversion runs in the API (inline driver) or media worker; lessons join the feed as they become ready.');
  console.log('Progress: GET /api/v1/lessons/<id>/video/status, or count `status` in MongoDB.');
}

// ---------------------------------------------------------------- cleanup

async function cleanup() {
  const { default: mongoose } = await import('mongoose');
  const { S3Client, ListObjectsV2Command, DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
  const { MONGODB_URI, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL } =
    process.env;
  if (!MONGODB_URI || !R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME || !R2_PUBLIC_URL) {
    console.error(`✖ MONGODB_URI and R2_* are needed in .env.${env} for --cleanup`);
    process.exit(1);
  }
  const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });
  const base = `${R2_PUBLIC_URL.replace(/\/+$/, '')}/`;

  async function deletePrefix(prefix) {
    let n = 0;
    let token;
    do {
      const res = await s3.send(new ListObjectsV2Command({ Bucket: R2_BUCKET_NAME, Prefix: prefix, ContinuationToken: token }));
      const keys = (res.Contents ?? []).map((o) => ({ Key: o.Key }));
      if (keys.length) {
        await s3.send(new DeleteObjectsCommand({ Bucket: R2_BUCKET_NAME, Delete: { Objects: keys, Quiet: true } }));
        n += keys.length;
      }
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
    return n;
  }

  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;
  const courses = await db
    .collection('courses')
    .find({ tags: TAG, title: { $regex: '^\\[Load test\\]' } }, { projection: { _id: 1, title: 1 } })
    .toArray();
  const sections = await db
    .collection('sections')
    .find({ courseId: { $in: courses.map((c) => c._id) } }, { projection: { lessons: 1 } })
    .toArray();
  await mongoose.disconnect();
  console.log(`Found ${courses.length} load-test course(s).`);

  let files = 0;
  for (const s of sections) {
    for (const l of s.lessons ?? []) {
      const id = String(l._id);
      if (/^[a-f0-9]{24}$/.test(id)) files += await deletePrefix(`videos/${id}/`); // HLS output
      const raw = l.video?.rawUrl ?? '';
      if (raw.startsWith(base)) {
        const key = decodeURIComponent(raw.slice(base.length));
        if (/^videos\/user_[^/]+\/[^/]+\.mp4$/.test(key)) files += await deletePrefix(key); // the upload
      }
    }
  }
  console.log(`Deleted ${files} R2 object(s).`);

  const token = await login();
  for (const c of courses) {
    await api('DELETE', `/courses/${c._id}`, undefined, token);
    console.log(`  deleted course ${c.title}`);
  }
  console.log('Cleanup done.');
}

(flag('--cleanup') ? cleanup() : load()).catch((e) => {
  console.error(`✖ ${e.message}`);
  process.exit(1);
});
