import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type BundleDocument = HydratedDocument<Bundle>;

@Schema({ timestamps: true })
export class Bundle {
  @Prop({ required: true, trim: true, maxlength: 160 })
  title: string;

  @Prop({ required: true, trim: true, maxlength: 1000 })
  description: string;

  @Prop({ default: '' })
  thumbnailUrl: string;

  @Prop({
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    default: [],
  })
  courseIds: mongoose.Types.ObjectId[];

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ default: 0, min: 0, max: 90 })
  discountPercent: number;

  @Prop({ default: true, index: true })
  isPublished: boolean;

  @Prop({ default: 0, min: 0 })
  enrolledCount: number;
}

export const BundleSchema = SchemaFactory.createForClass(Bundle);
