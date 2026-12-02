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
import {
  CurrentUser,
  CurrentUserPayload,
} from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CreateDiscussionDto, ReplyDiscussionDto } from '../dto/discussion.dto.js';
import { DiscussionsService } from '../service/discussions.service.js';

@Controller('discussions')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class DiscussionsController {
  constructor(private readonly discussionsService: DiscussionsService) {}

  @Public()
  @Get('course/:courseId')
  async listByCourse(
    @Param('courseId') courseId: string,
    @Query('lessonId') lessonId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.discussionsService.listByCourse(courseId, {
      lessonId,
      page,
      limit,
    });
  }

  @Post()
  async create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateDiscussionDto,
  ) {
    return this.discussionsService.create(user.userId, dto);
  }

  @Post(':id/reply')
  async addReply(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: ReplyDiscussionDto,
  ) {
    return this.discussionsService.addReply(id, user.userId, user.role, dto);
  }

  @Patch(':id/resolve')
  async toggleResolved(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.discussionsService.toggleResolved(id, user.userId, user.role);
  }

  @Get('manage')
  @RequirePermissions('courses:update_own')
  async listForAdmin(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('resolved') resolved?: string,
    @Query('courseId') courseId?: string,
  ) {
    return this.discussionsService.listForAdmin({
      page,
      limit,
      resolved,
      courseId,
    });
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.discussionsService.remove(id, user.userId, user.role);
  }
}
