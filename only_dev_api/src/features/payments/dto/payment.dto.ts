import { IsIn, IsMongoId, IsOptional, IsString } from 'class-validator';

export class CreatePaymentIntentDto {
  @IsIn(['course', 'bundle'])
  targetType: 'course' | 'bundle';

  @IsMongoId()
  targetId: string;

  @IsOptional()
  @IsString()
  couponCode?: string;

  @IsOptional()
  @IsString()
  currency?: string;
}
