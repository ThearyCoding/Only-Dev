import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GamificationController } from './controller/gamification.controller.js';
import {
  LearningStreak,
  LearningStreakSchema,
} from './schemas/learning-streak.schema.js';
import { GamificationService } from './service/gamification.service.js';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LearningStreak.name, schema: LearningStreakSchema },
    ]),
  ],
  controllers: [GamificationController],
  providers: [GamificationService],
  exports: [GamificationService],
})
export class GamificationModule {}
