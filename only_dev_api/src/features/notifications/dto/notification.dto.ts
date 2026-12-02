import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SendNotificationDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  body: string;

  @IsString()
  @IsIn(['all', 'role', 'user', 'course'])
  @IsOptional()
  targetType?: 'all' | 'role' | 'user' | 'course';

  @IsString()
  @IsOptional()
  targetValue?: string;
}
