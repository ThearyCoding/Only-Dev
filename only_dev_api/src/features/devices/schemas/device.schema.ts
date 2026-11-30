import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type DeviceDocument = Device & Document;

@Schema({ timestamps: true })
export class Device {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: mongoose.Types.ObjectId;

  @Prop({ required: true, trim: true })
  deviceId: string;

  @Prop({ default: '', trim: true })
  fcmToken: string;

  @Prop({
    required: true,
    enum: ['ios', 'android', 'web', 'macos', 'windows', 'linux', 'unknown'],
    default: 'unknown',
  })
  platform: string;

  @Prop({ default: '', trim: true })
  deviceName: string;

  @Prop({ default: '', trim: true })
  appVersion: string;

  @Prop({ default: true, index: true })
  isActive: boolean;

  @Prop({ default: () => new Date() })
  lastActiveAt: Date;
}

export const DeviceSchema = SchemaFactory.createForClass(Device);
DeviceSchema.index({ userId: 1, deviceId: 1 }, { unique: true });
DeviceSchema.index({ fcmToken: 1 });
