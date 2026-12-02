import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { EnrollmentsService } from '../service/enrollments.service.js';
import { CreateEnrollmentDto, GrantEnrollmentDto, UpdateProgressDto } from '../dto/enrollment.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';

@Controller('enrollments')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post()
  async enroll(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateEnrollmentDto,
  ) {
    return this.enrollmentsService.enroll(user.userId, dto);
  }

  @Get('my-courses')
  async getMyEnrolledCourses(@CurrentUser() user: CurrentUserPayload) {
    return this.enrollmentsService.getUserEnrolledCourses(user.userId);
  }

  @Get('check/:courseId')
  async checkEnrollment(
    @CurrentUser() user: CurrentUserPayload,
    @Param('courseId') courseId: string,
  ) {
    return this.enrollmentsService.isEnrolled(user.userId, courseId);
  }

  @Get('progress/:courseId')
  async getCourseProgress(
    @CurrentUser() user: CurrentUserPayload,
    @Param('courseId') courseId: string,
  ) {
    return this.enrollmentsService.getProgress(user.userId, courseId);
  }

  @Post('progress/:courseId')
  async updateProgress(
    @CurrentUser() user: CurrentUserPayload,
    @Param('courseId') courseId: string,
    @Body() dto: UpdateProgressDto,
  ) {
    return this.enrollmentsService.updateProgress(user.userId, courseId, dto);
  }

  @Get('manage')
  @RequirePermissions('enrollments:manage_any')
  async listAllEnrollments(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.enrollmentsService.findAllForAdmin({ page, limit, status });
  }

  @Post('grant')
  @RequirePermissions('enrollments:manage_any')
  async grantEnrollment(@Body() dto: GrantEnrollmentDto) {
    return this.enrollmentsService.grantAccess(dto.userId, dto.courseId);
  }

  @Patch(':id/revoke')
  @RequirePermissions('enrollments:manage_any')
  async revokeEnrollment(@Param('id') id: string) {
    return this.enrollmentsService.revokeAccess(id);
  }
}

