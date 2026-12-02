import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { RegisterDeviceDto } from '../dto/device.dto.js';
import { Device, DeviceDocument } from '../schemas/device.schema.js';

@Injectable()
export class DevicesService {
  constructor(
    @InjectModel(Device.name) private deviceModel: Model<DeviceDocument>,
  ) {}

  async registerDevice(
    userId: string,
    dto: RegisterDeviceDto,
  ): Promise<DeviceDocument> {
    const userObjId = new mongoose.Types.ObjectId(userId);

    return this.deviceModel
      .findOneAndUpdate(
        { userId: userObjId, deviceId: dto.deviceId.trim() },
        {
          $set: {
            userId: userObjId,
            deviceId: dto.deviceId.trim(),
            fcmToken: (dto.fcmToken ?? '').trim(),
            platform: dto.platform ?? 'unknown',
            deviceName: (dto.deviceName ?? '').trim(),
            appVersion: (dto.appVersion ?? '').trim(),
            isActive: true,
            lastActiveAt: new Date(),
          },
        },
        { upsert: true, new: true },
      )
      .exec();
  }

  async getMyDevices(userId: string): Promise<DeviceDocument[]> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    return this.deviceModel
      .find({ userId: userObjId, isActive: true })
      .sort({ lastActiveAt: -1 })
      .exec();
  }

  async unregisterDevice(
    userId: string,
    deviceId: string,
  ): Promise<{ revoked: boolean }> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const result = await this.deviceModel
      .updateOne(
        { userId: userObjId, deviceId: deviceId.trim() },
        { $set: { isActive: false, fcmToken: '' } },
      )
      .exec();
    return { revoked: result.modifiedCount > 0 };
  }

  async getActiveTokensForUser(userId: string): Promise<string[]> {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const devices = await this.deviceModel
      .find({
        userId: userObjId,
        isActive: true,
        fcmToken: { $ne: '' },
      })
      .select('fcmToken')
      .lean()
      .exec();

    return Array.from(
      new Set(
        devices
          .map((d) => (d.fcmToken ?? '').trim())
          .filter((t) => t.length > 0),
      ),
    );
  }

  async getAllActiveTokens(): Promise<string[]> {
    const devices = await this.deviceModel
      .find({ isActive: true, fcmToken: { $ne: '' } })
      .select('fcmToken')
      .lean()
      .exec();

    return Array.from(
      new Set(
        devices.map((d) => (d.fcmToken ?? '').trim()).filter((t) => t.length > 0),
      ),
    );
  }

  async getActiveTokensForUsers(userIds: string[]): Promise<string[]> {
    if (userIds.length === 0) return [];
    const objectIds = userIds
      .filter((id) => mongoose.isValidObjectId(id))
      .map((id) => new mongoose.Types.ObjectId(id));
    if (objectIds.length === 0) return [];

    const devices = await this.deviceModel
      .find({
        userId: { $in: objectIds },
        isActive: true,
        fcmToken: { $ne: '' },
      })
      .select('fcmToken')
      .lean()
      .exec();

    return Array.from(
      new Set(
        devices.map((d) => (d.fcmToken ?? '').trim()).filter((t) => t.length > 0),
      ),
    );
  }

  async deactivateTokens(tokens: string[]): Promise<void> {
    const cleaned = tokens.map((t) => t.trim()).filter((t) => t.length > 0);
    if (cleaned.length === 0) return;

    await this.deviceModel
      .updateMany(
        { fcmToken: { $in: cleaned } },
        { $set: { isActive: false, fcmToken: '' } },
      )
      .exec();
  }
}
