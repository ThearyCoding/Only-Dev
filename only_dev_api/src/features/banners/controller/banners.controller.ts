import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CreateBannerDto, UpdateBannerDto } from '../dto/banner.dto.js';
import { BannersService } from '../service/banners.service.js';

@Controller('banners')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  @Public()
  @Get()
  async getActiveBanners() {
    return this.bannersService.findAllActive();
  }

  @Get('manage')
  @RequirePermissions('courses:publish')
  async getBannersForManagement() {
    return this.bannersService.findAllForManagement();
  }

  @Post()
  @RequirePermissions('courses:publish')
  async createBanner(
    @Body() dto: CreateBannerDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bannersService.create(dto, user.userId);
  }

  @Put(':id')
  @RequirePermissions('courses:publish')
  async updateBanner(
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bannersService.update(id, dto, user.userId);
  }

  @Delete(':id')
  @RequirePermissions('courses:publish')
  async deleteBanner(@Param('id') id: string) {
    return this.bannersService.delete(id);
  }
}
