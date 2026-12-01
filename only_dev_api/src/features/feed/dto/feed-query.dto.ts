import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

export class FeedQueryDto {
  /** Opaque cursor from the previous page's `next_cursor`. */
  @IsOptional()
  @Matches(/^\d{1,6}$/, { message: 'cursor is invalid' })
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  limit?: number;
}
