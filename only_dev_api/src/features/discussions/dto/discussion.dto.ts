import { IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDiscussionDto {
  @IsMongoId()
  courseId: string;

  @IsOptional()
  @IsMongoId()
  lessonId?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @IsString()
  @MinLength(3)
  @MaxLength(4000)
  body: string;
}

export class ReplyDiscussionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body: string;
}
