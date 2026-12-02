import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type LearningStreakDocument = HydratedDocument<LearningStreak>;

@Schema({ timestamps: true })
export class LearningStreak {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: mongoose.Types.ObjectId;

  @Prop({ default: 0, min: 0 })
  currentStreakDays: number;

  @Prop({ default: 0, min: 0 })
  longestStreakDays: number;

  @Prop({ required: false })
  lastActivityDate?: string; // YYYY-MM-DD (UTC)

  @Prop({ default: 0, min: 0 })
  totalLessonsCompleted: number;

  @Prop({ type: [String], default: [] })
  unlockedBadges: string[];
}

export const LearningStreakSchema = SchemaFactory.createForClass(LearningStreak);
