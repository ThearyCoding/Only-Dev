import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type CertificateDocument = Certificate & Document;

@Schema({ timestamps: true })
export class Certificate {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, index: true })
  certificateCode: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true })
  courseId: mongoose.Types.ObjectId;

  @Prop({ default: Date.now })
  issuedAt: Date;

  @Prop({ enum: ['active', 'revoked'], default: 'active', index: true })
  status: string;

  @Prop({ enum: ['system', 'admin'], default: 'system' })
  issuedBy: string;
}

export const CertificateSchema = SchemaFactory.createForClass(Certificate);
CertificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });
