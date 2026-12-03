import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnrollmentsModule } from '../enrollments/enrollments.module.js';
import { BundlesController } from './controller/bundles.controller.js';
import { Bundle, BundleSchema } from './schemas/bundle.schema.js';
import { BundlesService } from './service/bundles.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Bundle.name, schema: BundleSchema }]),
    EnrollmentsModule,
  ],
  controllers: [BundlesController],
  providers: [BundlesService],
  exports: [BundlesService],
})
export class BundlesModule {}
