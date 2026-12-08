// Compute `dominantColor` for courses that do not have one yet.
//
//   npm run courses:backfill-colors            # courses without a color
//   npm run courses:backfill-colors -- --force # every course
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppModule } from '../../../app.module.js';
import { Course, CourseDocument } from '../schemas/course.schema.js';
import { CourseColorService } from '../service/course-color.service.js';

async function bootstrap() {
  const force = process.argv.includes('--force');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const courses = app.get<Model<CourseDocument>>(getModelToken(Course.name));
  const colors = app.get(CourseColorService);

  const filter = force ? {} : { $or: [{ dominantColor: null }, { dominantColor: { $exists: false } }] };
  const list = await courses.find(filter).select('_id title').lean();
  console.log(`Computing dominant color for ${list.length} course(s)…`);
  let ok = 0;
  for (const c of list) {
    const color = await colors.refresh(c._id.toString());
    console.log(`  ${color ? '✓' : '✖'} ${color ?? 'failed'}  ${c.title}`);
    if (color) ok++;
  }
  console.log(`Done: ${ok}/${list.length} updated.`);
  await app.close();
}

await bootstrap();
