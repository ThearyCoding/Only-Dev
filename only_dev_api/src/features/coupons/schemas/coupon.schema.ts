import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type CouponDocument = HydratedDocument<Coupon>;

@Schema({ timestamps: true })
export class Coupon {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, index: true })
  code: string;

  @Prop({ required: true, min: 1, max: 100 })
  discountPercent: number;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: false })
  courseId?: mongoose.Types.ObjectId;

  @Prop({ required: false, min: 1 })
  maxUses?: number;

  @Prop({ default: 0, min: 0 })
  usedCount: number;

  @Prop({ required: false })
  expiresAt?: Date;

  @Prop({ default: true, index: true })
  isActive: boolean;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);
