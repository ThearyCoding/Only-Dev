// Delete HLS versions that a re-process replaced.
//
//   npm run videos:cleanup-hls                     # every lesson, 24 h grace
//   npm run videos:cleanup-hls -- --grace-hours 0  # also just-replaced ones
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../../app.module.js';
import { HlsCleanupService } from '../service/hls-cleanup.service.js';

async function bootstrap() {
  const args = process.argv.slice(2);
  const graceIdx = args.indexOf('--grace-hours');
  const graceHours = graceIdx >= 0 ? Number(args[graceIdx + 1]) : undefined;

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'error', 'warn'] });
  const cleanup = app.get(HlsCleanupService);
  const report = await cleanup.sweep({
    graceMs: graceHours !== undefined && Number.isFinite(graceHours) ? graceHours * 3_600_000 : undefined,
  });
  console.log(
    `Checked ${report.lessons} lesson(s): deleted ${report.deletedVersions} old version(s), ${report.deletedFiles} file(s).`,
  );
  await app.close();
  process.exit(0);
}

bootstrap().catch((err) => {
  console.error('HLS cleanup failed:', err);
  process.exit(1);
});
