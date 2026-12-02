import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { CoursesService } from '../service/courses.service.js';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CreateSectionDto,
  UpdateSectionDto,
  CreateLessonDto,
  UpdateLessonDto,
} from '../dto/course.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';

@Controller('courses')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Public()
  @Get()
  async getCourses(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('level') level?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @CurrentUser() user?: CurrentUserPayload,
  ) {
    return this.coursesService.findAll(
      { page, limit, category, level, search, status },
      user?.userId,
    );
  }

  @Get('manage')
  @RequirePermissions('courses:create')
  async getCoursesForManagement(
    @CurrentUser() user: CurrentUserPayload,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('level') level?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.coursesService.findAllForManagement(
      { page, limit, category, level, search, status },
      user.userId,
      user.role,
    );
  }

  @Public()
  @Get('get-detail/:id')
  async getCourseDetailById(
    @Param('id') id: string,
    @CurrentUser() user?: CurrentUserPayload,
  ) {
    return this.coursesService.findById(id, true, user?.userId);
  }

  @Public()
  @Get('get-detail')
  async getCourseDetailByQuery(
    @Query('id') id?: string,
    @Query('course_id') courseId?: string,
    @CurrentUser() user?: CurrentUserPayload,
  ) {
    const targetId = id || courseId;
    if (!targetId) {
      throw new BadRequestException('Course id is required');
    }
    return this.coursesService.findById(targetId, true, user?.userId);
  }

  @Public()
  @Get(':id')
  async getCourseById(
    @Param('id') id: string,
    @CurrentUser() user?: CurrentUserPayload,
  ) {
    return this.coursesService.findById(id, true, user?.userId);
  }

  @Post()
  @RequirePermissions('courses:create')
  async createCourse(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateCourseDto,
  ) {
    return this.coursesService.create(dto, user.userId);
  }

  @Put(':id')
  @RequirePermissions('courses:update_own')
  async updateCourse(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.coursesService.update(id, dto, user.userId, user.role);
  }

  @Patch(':id/publish')
  @RequirePermissions('courses:publish')
  async publishCourse(@Param('id') id: string) {
    return this.coursesService.publish(id);
  }

  @Post(':id/sections')
  @RequirePermissions('courses:update_own')
  async addSection(
    @Param('id') courseId: string,
    @Body() dto: CreateSectionDto,
  ) {
    return this.coursesService.addSection(courseId, dto);
  }

  @Post('sections/:sectionId/lessons')
  @RequirePermissions('courses:update_own')
  async addLesson(
    @Param('sectionId') sectionId: string,
    @Body() dto: CreateLessonDto,
  ) {
    return this.coursesService.addLessonToSection(sectionId, dto);
  }

  @Patch('sections/:sectionId')
  @RequirePermissions('courses:update_own')
  async updateSection(
    @Param('sectionId') sectionId: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdateSectionDto,
  ) {
    return this.coursesService.updateSection(sectionId, dto, user.userId, user.role);
  }

  @Delete('sections/:sectionId')
  @RequirePermissions('courses:update_own')
  async deleteSection(
    @Param('sectionId') sectionId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.coursesService.deleteSection(sectionId, user.userId, user.role);
  }

  @Patch('sections/:sectionId/lessons/:lessonId')
  @RequirePermissions('courses:update_own')
  async updateLesson(
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.coursesService.updateLesson(
      sectionId,
      lessonId,
      dto,
      user.userId,
      user.role,
    );
  }

  @Delete('sections/:sectionId/lessons/:lessonId')
  @RequirePermissions('courses:update_own')
  async deleteLesson(
    @Param('sectionId') sectionId: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.coursesService.deleteLesson(sectionId, lessonId, user.userId, user.role);
  }

  @Delete(':id')
  @RequirePermissions('courses:delete_any')
  async deleteCourse(@Param('id') id: string) {
    return this.coursesService.delete(id);
  }
}

