import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { SendNotificationDto } from '../dto/notification.dto.js';
import { NotificationsCenterService } from '../service/notifications-center.service.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class NotificationsCenterController {
  constructor(private readonly service: NotificationsCenterService) {}

  @Get()
  @RequirePermissions('users:read')
  async listLogs(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.service.listLogs({ page, limit });
  }

  @Post('send')
  @RequirePermissions('users:manage_roles')
  async sendNotification(
    @Body() dto: SendNotificationDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.service.sendNotification(dto, user.userId);
  }
}
