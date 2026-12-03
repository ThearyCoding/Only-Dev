import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Bundle, BundleSchema } from '../bundles/schemas/bundle.schema.js';
import { BundlesModule } from '../bundles/bundles.module.js';
import { CouponsModule } from '../coupons/coupons.module.js';
import { Course, CourseSchema } from '../courses/schemas/course.schema.js';
import { EnrollmentsModule } from '../enrollments/enrollments.module.js';
import { PaymentsController } from './controller/payments.controller.js';
import { PaymentsService } from './service/payments.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: Bundle.name, schema: BundleSchema },
    ]),
    EnrollmentsModule,
    BundlesModule,
    CouponsModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
