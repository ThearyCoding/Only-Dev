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
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CreateCouponDto, ValidateCouponDto } from '../dto/coupon.dto.js';
import { CouponsService } from '../service/coupons.service.js';

@Controller('coupons')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post('validate')
  async validateCoupon(@Body() dto: ValidateCouponDto) {
    return this.couponsService.validate(dto.code, dto.courseId);
  }

  @Get('manage')
  @RequirePermissions('courses:publish')
  async listCoupons(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('active') active?: string,
  ) {
    return this.couponsService.listForAdmin({ page, limit, active });
  }

  @Post()
  @RequirePermissions('courses:publish')
  async createCoupon(
    @Body() dto: CreateCouponDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.couponsService.create(dto, user.userId);
  }

  @Patch(':id/toggle')
  @RequirePermissions('courses:publish')
  async toggleCoupon(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.couponsService.toggleActive(id, user.userId);
  }

  @Delete(':id')
  @RequirePermissions('courses:publish')
  async deleteCoupon(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.couponsService.remove(id, user.userId);
  }
}
