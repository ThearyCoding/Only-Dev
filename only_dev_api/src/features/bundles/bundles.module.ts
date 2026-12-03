import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CouponsModule } from '../coupons/coupons.module.js';
import { EnrollmentsModule } from '../enrollments/enrollments.module.js';
import { BundlesController } from './controller/bundles.controller.js';
import { Bundle, BundleSchema } from './schemas/bundle.schema.js';
import { BundlesService } from './service/bundles.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Bundle.name, schema: BundleSchema }]),
    EnrollmentsModule,
    CouponsModule,
  ],
  controllers: [BundlesController],
  providers: [BundlesService],
  exports: [BundlesService],
})
export class BundlesModule {}
