import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { IssueCertificateDto } from '../dto/certificate.dto.js';
import { CertificatesService } from '../service/certificates.service.js';

@Controller('certificates')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Public()
  @Get('verify/:code')
  async verifyCertificate(@Param('code') code: string) {
    return this.certificatesService.verifyByCode(code);
  }

  @Get('my')
  async getMyCertificates(@CurrentUser() user: CurrentUserPayload) {
    return this.certificatesService.getMyCertificates(user.userId);
  }

  @Post('claim/:courseId')
  async claimCertificate(
    @CurrentUser() user: CurrentUserPayload,
    @Param('courseId') courseId: string,
  ) {
    return this.certificatesService.claimMyCertificate(user.userId, courseId);
  }

  @Get('manage')
  @RequirePermissions('enrollments:manage_any')
  async listCertificates(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.certificatesService.listForAdmin({ page, limit, status });
  }

  @Post('issue')
  @RequirePermissions('enrollments:manage_any')
  async issueCertificate(@Body() dto: IssueCertificateDto) {
    return this.certificatesService.adminIssue(dto);
  }

  @Patch(':id/revoke')
  @RequirePermissions('enrollments:manage_any')
  async revokeCertificate(@Param('id') id: string) {
    return this.certificatesService.revoke(id);
  }
}
