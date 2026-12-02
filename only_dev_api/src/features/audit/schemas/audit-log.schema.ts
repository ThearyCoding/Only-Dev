import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ timestamps: true })
export class AuditLog {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false, index: true })
  actorId?: mongoose.Types.ObjectId;

  @Prop({ required: true, trim: true, index: true })
  action: string;

  @Prop({ required: true, trim: true, index: true })
  resourceType: string;

  @Prop({ required: false, trim: true })
  resourceId?: string;

  @Prop({ required: true, trim: true, maxlength: 500 })
  summary: string;

  @Prop({ type: Object, required: false })
  metadata?: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1 });
