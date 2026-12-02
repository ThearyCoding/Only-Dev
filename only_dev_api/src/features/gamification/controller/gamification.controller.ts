import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../../../common/decorators/current-user.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { GamificationService } from '../service/gamification.service.js';

@Controller('gamification')
@UseGuards(JwtAuthGuard)
export class GamificationController {
  constructor(private readonly gamificationService: GamificationService) {}

  @Public()
  @Get('leaderboard')
  async getLeaderboard(@Query('limit') limit?: number) {
    return this.gamificationService.getLeaderboard(limit);
  }

  @Get('my')
  async getMyProfile(@CurrentUser() user: CurrentUserPayload) {
    return this.gamificationService.getMyProfile(user.userId);
  }

  @Post('ping')
  async recordActivity(@CurrentUser() user: CurrentUserPayload) {
    return this.gamificationService.recordLessonCompleted(user.userId);
  }
}
