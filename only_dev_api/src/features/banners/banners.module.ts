import { Module } from '@nestjs/common';
import { HomeModule } from '../home/home.module.js';
import { BannersController } from './controller/banners.controller.js';
import { BannersService } from './service/banners.service.js';

@Module({
  imports: [HomeModule],
  controllers: [BannersController],
  providers: [BannersService],
  exports: [BannersService],
})
export class BannersModule {}
