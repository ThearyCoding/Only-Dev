import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { QuizzesService } from '../service/quizzes.service.js';
import { CreateQuizDto, UpdateQuizDto, SubmitQuizDto } from '../dto/quiz.dto.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DynamicRbacGuard } from '../../../common/guards/roles.guard.js';
import { CurrentUser, CurrentUserPayload } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator.js';

@Controller('quizzes')
@UseGuards(JwtAuthGuard, DynamicRbacGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @RequirePermissions('quizzes:manage_own')
  async createQuiz(@Body() dto: CreateQuizDto) {
    return this.quizzesService.create(dto);
  }

  @Get('attempts/my')
  async getAllMyAttempts(@CurrentUser() user: CurrentUserPayload) {
    return this.quizzesService.getMyAllSubmissions(user.userId);
  }

  @Get('course/:courseId')
  async getQuizzesByCourse(@Param('courseId') courseId: string) {
    return this.quizzesService.findByCourseId(courseId);
  }

  @Get(':id/stats')
  @RequirePermissions('quizzes:manage_own')
  async getQuizStats(@Param('id') id: string) {
    return this.quizzesService.getQuizStats(id);
  }

  @Get(':id/manage')
  @RequirePermissions('quizzes:manage_own')
  async getQuizForManagement(@Param('id') id: string) {
    return this.quizzesService.findByIdForManagement(id);
  }

  @Put(':id')
  @RequirePermissions('quizzes:manage_own')
  async updateQuiz(@Param('id') id: string, @Body() dto: UpdateQuizDto) {
    return this.quizzesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('quizzes:manage_own')
  async deleteQuiz(@Param('id') id: string) {
    return this.quizzesService.delete(id);
  }

  @Get(':id')
  async getQuizForTaking(@Param('id') id: string) {
    return this.quizzesService.getQuizForStudent(id);
  }

  @Post(':id/submit')
  async submitQuiz(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') quizId: string,
    @Body() dto: SubmitQuizDto,
  ) {
    return this.quizzesService.submitAttempt(quizId, user.userId, dto);
  }

  @Get(':id/attempts')
  async getMyAttempts(
    @CurrentUser() user: CurrentUserPayload,
    @Param('id') quizId: string,
  ) {
    return this.quizzesService.getUserSubmissions(quizId, user.userId);
  }
}

