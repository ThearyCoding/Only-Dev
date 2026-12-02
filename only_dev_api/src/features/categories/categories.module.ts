import { Module } from '@nestjs/common';
import { HomeModule } from '../home/home.module.js';
import { CategoriesController } from './controller/categories.controller.js';
import { CategoriesService } from './service/categories.service.js';

@Module({
  imports: [HomeModule],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
