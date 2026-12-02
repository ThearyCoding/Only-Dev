import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type PayoutDocument = Payout & Document;

@Schema({ timestamps: true })
export class Payout {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true })
  instructorId: mongoose.Types.ObjectId;

  @Prop({ required: true, min: 1 })
  amountUsd: number;

  @Prop({
    enum: ['pending', 'approved', 'paid', 'rejected'],
    default: 'pending',
    index: true,
  })
  status: string;

  @Prop({
    enum: ['bank_transfer', 'aba', 'paypal', 'manual'],
    default: 'bank_transfer',
  })
  paymentMethod: string;

  @Prop({ default: '' })
  accountDetails?: string;

  @Prop({ default: '' })
  notes?: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User' })
  processedBy?: mongoose.Types.ObjectId;

  @Prop()
  processedAt?: Date;
}

export const PayoutSchema = SchemaFactory.createForClass(Payout);
PayoutSchema.index({ instructorId: 1, status: 1, createdAt: -1 });
