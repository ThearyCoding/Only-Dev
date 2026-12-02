import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto.js';
import { CategoriesService } from '../service/categories.service.js';

@Controller('categories')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  async getActiveCategories() {
    return this.categoriesService.findAllActive();
  }

  @Get('manage')
  @RequirePermissions('courses:create')
  async getCategoriesForManagement() {
    return this.categoriesService.findAllForManagement();
  }

  @Post()
  @RequirePermissions('courses:publish')
  async createCategory(
    @Body() dto: CreateCategoryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.categoriesService.create(dto, user.userId);
  }

  @Put(':id')
  @RequirePermissions('courses:publish')
  async updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.categoriesService.update(id, dto, user.userId);
  }

  @Delete(':id')
  @RequirePermissions('courses:publish')
  async deleteCategory(@Param('id') id: string) {
    return this.categoriesService.delete(id);
  }
}
