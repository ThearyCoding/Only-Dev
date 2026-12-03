import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RedisModule } from './common/redis/redis.module.js';
import { NotificationsModule } from './common/notifications/notifications.module.js';
import { RolesModule } from './features/roles/roles.module.js';
import { UsersModule } from './features/users/users.module.js';
import { AuthModule } from './features/auth/auth.module.js';
import { CoursesModule } from './features/courses/courses.module.js';
import { EnrollmentsModule } from './features/enrollments/enrollments.module.js';
import { QuizzesModule } from './features/quizzes/quizzes.module.js';
import { StorageModule } from './features/storage/storage.module.js';
import { HomeModule } from './features/home/home.module.js';
import { FeedModule } from './features/feed/feed.module.js';
import { MediaModule } from './features/media/media.module.js';
import { DevicesModule } from './features/devices/devices.module.js';
import { AnalyticsModule } from './features/analytics/analytics.module.js';
import { CategoriesModule } from './features/categories/categories.module.js';
import { BannersModule } from './features/banners/banners.module.js';
import { PayoutsModule } from './features/payouts/payouts.module.js';
import { NotificationsCenterModule } from './features/notifications/notifications-center.module.js';
import { ReviewsModule } from './features/reviews/reviews.module.js';
import { CertificatesModule } from './features/certificates/certificates.module.js';
import { DiscussionsModule } from './features/discussions/discussions.module.js';
import { AuditModule } from './features/audit/audit.module.js';
import { CouponsModule } from './features/coupons/coupons.module.js';
import { BookmarksModule } from './features/bookmarks/bookmarks.module.js';
import { AnnouncementsModule } from './features/announcements/announcements.module.js';
import { GamificationModule } from './features/gamification/gamification.module.js';
import { BundlesModule } from './features/bundles/bundles.module.js';
import { PaymentsModule } from './features/payments/payments.module.js';
import { SeedModule } from './seed/seed.module.js';
import { AppController } from './app.controller.js';

@Module({
  imports: [
    // Multi-environment Configuration: loads .env.<NODE_ENV>.local, .env.<NODE_ENV>, .env.local, .env
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        `.env.${process.env.NODE_ENV || 'development'}.local`,
        `.env.${process.env.NODE_ENV || 'development'}`,
        '.env.local',
        '.env',
      ],
    }),

    // MongoDB connection via Mongoose
    MongooseModule.forRootAsync({
      imports: ConfigModule ? [ConfigModule] : [],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>(
          'MONGODB_URI',
          'mongodb://127.0.0.1:27017/onlydev_dev',
        ),
      }),
    }),

    // Global Redis caching & token blacklist
    RedisModule,
    NotificationsModule,

    // Feature Modules
    RolesModule,
    UsersModule,
    AuthModule,
    CoursesModule,
    EnrollmentsModule,
    QuizzesModule,
    StorageModule,
    HomeModule,
    FeedModule,
    MediaModule,
    DevicesModule,
    AnalyticsModule,
    CategoriesModule,
    BannersModule,
    PayoutsModule,
    NotificationsCenterModule,
    ReviewsModule,
    CertificatesModule,
    DiscussionsModule,
    AuditModule,
    CouponsModule,
    BookmarksModule,
    AnnouncementsModule,
    GamificationModule,
    BundlesModule,
    PaymentsModule,
    SeedModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
