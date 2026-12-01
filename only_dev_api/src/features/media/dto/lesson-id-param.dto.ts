import { IsMongoId } from 'class-validator';

export class LessonIdParamDto {
  @IsMongoId({ message: 'id must be a valid lesson id' })
  id: string;
}
