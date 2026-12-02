import { IsNotEmpty, IsString } from 'class-validator';

export class IssueCertificateDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  courseId: string;
}
