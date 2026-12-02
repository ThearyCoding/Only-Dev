import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CreateReviewDto, ModerateReviewDto } from '../dto/review.dto.js';
import { ReviewsService } from '../service/reviews.service.js';

@Controller('reviews')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('course/:courseId')
  async getCourseReviews(@Param('courseId') courseId: string) {
    return this.reviewsService.findByCoursePublic(courseId);
  }

  @Post('course/:courseId')
  async createOrUpdateReview(
    @Param('courseId') courseId: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.createOrUpdate(courseId, user.userId, dto);
  }

  @Get('manage')
  @RequirePermissions('courses:update_own')
  async listReviewsForModeration(
    @CurrentUser() user: CurrentUserPayload,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('courseId') courseId?: string,
  ) {
    return this.reviewsService.findAllForModeration(
      { page, limit, status, courseId },
      user.userId,
      user.role,
    );
  }

  @Patch(':id/moderate')
  @RequirePermissions('courses:publish')
  async moderateReview(
    @Param('id') id: string,
    @Body() dto: ModerateReviewDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.reviewsService.moderate(id, dto, user.userId);
  }

  @Delete(':id')
  @RequirePermissions('courses:delete_any')
  async deleteReview(@Param('id') id: string) {
    return this.reviewsService.delete(id);
  }
}
