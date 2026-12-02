import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

@Schema({ _id: true })
export class DiscussionReply {
  _id?: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  userId: mongoose.Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 2000 })
  body: string;

  @Prop({ default: false })
  isInstructorReply: boolean;

  @Prop({ default: () => new Date() })
  createdAt: Date;
}

export const DiscussionReplySchema = SchemaFactory.createForClass(DiscussionReply);

export type DiscussionDocument = HydratedDocument<Discussion>;

@Schema({ timestamps: true })
export class Discussion {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true })
  courseId: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: false, index: true })
  lessonId?: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: mongoose.Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 200 })
  title: string;

  @Prop({ required: true, trim: true, maxlength: 4000 })
  body: string;

  @Prop({ default: false, index: true })
  isResolved: boolean;

  @Prop({ default: false })
  isPinned: boolean;

  @Prop({ type: [DiscussionReplySchema], default: [] })
  replies: DiscussionReply[];
}

export const DiscussionSchema = SchemaFactory.createForClass(Discussion);
DiscussionSchema.index({ courseId: 1, isPinned: -1, createdAt: -1 });
