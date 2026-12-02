import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { BookmarksService } from '../service/bookmarks.service.js';

@Controller('bookmarks')
@UseGuards(JwtAuthGuard)
export class BookmarksController {
  constructor(private readonly bookmarksService: BookmarksService) {}

  @Get('my')
  async getMyBookmarks(@CurrentUser() user: CurrentUserPayload) {
    return this.bookmarksService.getMyBookmarks(user.userId);
  }

  @Get('check/:courseId')
  async checkBookmark(
    @Param('courseId') courseId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bookmarksService.isBookmarked(user.userId, courseId);
  }

  @Post(':courseId/toggle')
  async toggleBookmark(
    @Param('courseId') courseId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bookmarksService.toggle(user.userId, courseId);
  }
}
