import { Body, Controller, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CreatePayoutDto, UpdatePayoutStatusDto } from '../dto/payout.dto.js';
import { PayoutsService } from '../service/payouts.service.js';

@Controller('payouts')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class PayoutsController {
  constructor(private readonly payoutsService: PayoutsService) {}

  @Get('summary')
  @RequirePermissions('courses:create')
  async getSummary(@CurrentUser() user: CurrentUserPayload) {
    return this.payoutsService.getEarningsSummary(user.userId, user.role);
  }

  @Get('export/csv')
  @RequirePermissions('courses:create')
  async exportPayoutsCsv(
    @CurrentUser() user: CurrentUserPayload,
    @Res() res: Response,
    @Query('status') status?: string,
  ) {
    const csv = await this.payoutsService.exportCsv({ status }, user.userId, user.role);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="payouts.csv"');
    res.send(csv);
  }

  @Get()
  @RequirePermissions('courses:create')
  async listPayouts(
    @CurrentUser() user: CurrentUserPayload,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.payoutsService.listPayouts({ page, limit, status }, user.userId, user.role);
  }

  @Post('request')
  @RequirePermissions('courses:create')
  async requestPayout(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreatePayoutDto,
  ) {
    return this.payoutsService.requestPayout(dto, user.userId);
  }

  @Patch(':id/status')
  @RequirePermissions('enrollments:manage_any')
  async updatePayoutStatus(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdatePayoutStatusDto,
  ) {
    return this.payoutsService.updateStatus(id, dto, user.userId);
  }
}
