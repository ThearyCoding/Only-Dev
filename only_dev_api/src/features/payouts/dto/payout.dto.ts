import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreatePayoutDto {
  @IsNumber()
  @Min(1)
  amountUsd: number;

  @IsString()
  @IsIn(['bank_transfer', 'aba', 'paypal', 'manual'])
  @IsOptional()
  paymentMethod?: string;

  @IsString()
  @IsOptional()
  accountDetails?: string;
}

export class UpdatePayoutStatusDto {
  @IsString()
  @IsIn(['approved', 'paid', 'rejected'])
  status: 'approved' | 'paid' | 'rejected';

  @IsString()
  @IsOptional()
  notes?: string;
}
