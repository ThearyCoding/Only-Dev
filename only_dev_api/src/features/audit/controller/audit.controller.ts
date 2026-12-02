import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { AuditService } from '../service/audit.service.js';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions('roles:read')
  async listAuditLogs(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('resourceType') resourceType?: string,
    @Query('action') action?: string,
  ) {
    return this.auditService.listForAdmin({
      page,
      limit,
      resourceType,
      action,
    });
  }
}
