import { IsIn, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @IsOptional()
  comment?: string;
}

export class ModerateReviewDto {
  @IsString()
  @IsIn(['published', 'hidden'])
  status: 'published' | 'hidden';
}
