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
import {
  CreateBundleDto,
  EnrollBundleDto,
  UpdateBundleDto,
} from '../dto/bundle.dto.js';
import { BundlesService } from '../service/bundles.service.js';

@Controller('bundles')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class BundlesController {
  constructor(private readonly bundlesService: BundlesService) {}

  @Public()
  @Get()
  async listPublic() {
    return this.bundlesService.listPublic();
  }

  @Get('manage')
  @RequirePermissions('courses:publish')
  async listForAdmin(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.bundlesService.listForAdmin({ page, limit });
  }

  @Get(':id')
  @RequirePermissions('courses:publish')
  async findById(@Param('id') id: string) {
    return this.bundlesService.findById(id);
  }

  @Post()
  @RequirePermissions('courses:publish')
  async create(
    @Body() dto: CreateBundleDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bundlesService.create(dto, user.userId);
  }

  @Patch(':id')
  @RequirePermissions('courses:publish')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateBundleDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bundlesService.update(id, dto, user.userId);
  }

  @Patch(':id/publish')
  @RequirePermissions('courses:publish')
  async togglePublish(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bundlesService.togglePublish(id, user.userId);
  }

  @Post(':id/enroll')
  async enrollBundle(
    @Param('id') id: string,
    @Body() dto: EnrollBundleDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bundlesService.enrollBundle(id, user.userId, dto?.couponCode);
  }

  @Delete(':id')
  @RequirePermissions('courses:publish')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.bundlesService.remove(id, user.userId);
  }
}
