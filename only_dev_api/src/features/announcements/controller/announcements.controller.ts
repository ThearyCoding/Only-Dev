import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { CreateAnnouncementDto } from '../dto/announcement.dto.js';
import { AnnouncementsService } from '../service/announcements.service.js';

@Controller('announcements')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Public()
  @Get('course/:courseId')
  async listByCourse(@Param('courseId') courseId: string) {
    return this.announcementsService.listByCourse(courseId);
  }

  @Get('manage')
  @RequirePermissions('courses:update_own')
  async listForAdmin(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('courseId') courseId?: string,
  ) {
    return this.announcementsService.listForAdmin({ page, limit, courseId });
  }

  @Post()
  @RequirePermissions('courses:update_own')
  async create(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateAnnouncementDto,
  ) {
    return this.announcementsService.create(user.userId, dto);
  }

  @Delete(':id')
  @RequirePermissions('courses:update_own')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.announcementsService.remove(id, user.userId);
  }
}
