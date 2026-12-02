import { Controller, Get, UseGuards } from '@nestjs/common';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { AnalyticsService } from '../service/analytics.service.js';

@Controller('analytics')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @RequirePermissions('analytics:view')
  async getOverview() {
    return this.analyticsService.getOverview();
  }
}
