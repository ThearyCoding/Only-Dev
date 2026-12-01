import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { FeedPage, FeedService } from '../service/feed.service.js';
import { FeedQueryDto } from '../dto/feed-query.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';

@Controller('feed')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  /** GET /api/v1/feed?cursor=&limit= — one request per feed page. */
  @Public()
  @Get()
  async getFeed(
    @Query() query: FeedQueryDto,
    @CurrentUser() user?: CurrentUserPayload,
  ): Promise<FeedPage> {
    return this.feedService.getFeed(query.cursor, query.limit, user?.userId);
  }
}
