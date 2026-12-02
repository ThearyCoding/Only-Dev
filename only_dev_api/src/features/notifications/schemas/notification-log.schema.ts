import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type NotificationLogDocument = NotificationLog & Document;

@Schema({ timestamps: true })
export class NotificationLog {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  body: string;

  @Prop({
    enum: ['all', 'role', 'user', 'course'],
    default: 'all',
  })
  targetType: string;

  @Prop({ default: '' })
  targetValue?: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  sentBy: mongoose.Types.ObjectId;

  @Prop({ default: 0 })
  tokensCount: number;

  @Prop({ default: 0 })
  successCount: number;
}

export const NotificationLogSchema = SchemaFactory.createForClass(NotificationLog);
NotificationLogSchema.index({ createdAt: -1 });
