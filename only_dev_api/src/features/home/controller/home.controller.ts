import { Controller, Get, UseGuards } from '@nestjs/common';
import { HomeService, HomeScreenResponse } from '../service/home.service.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';

@Controller('home')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Public()
  @Get()
  async getHomeScreen(
    @CurrentUser() user?: CurrentUserPayload,
  ): Promise<HomeScreenResponse> {
    return this.homeService.getHomeScreenData(user?.userId);
  }

  // Alias route supporting GET /home/get-home
  @Public()
  @Get('get-home')
  async getHomeAlias(
    @CurrentUser() user?: CurrentUserPayload,
  ): Promise<HomeScreenResponse> {
    return this.homeService.getHomeScreenData(user?.userId);
  }
}

