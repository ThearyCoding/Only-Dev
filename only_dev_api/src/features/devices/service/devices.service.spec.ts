import { describe, it, expect, vi } from 'vitest';
import mongoose from 'mongoose';
import { DevicesService } from './devices.service.js';

describe('DevicesService', () => {
  const userId = new mongoose.Types.ObjectId().toString();

  it('registers or updates a device via upsert', async () => {
    const savedDoc = { deviceId: 'dev-1', fcmToken: 'tok-1', isActive: true };
    const exec = vi.fn().mockResolvedValue(savedDoc);
    const findOneAndUpdate = vi.fn().mockReturnValue({ exec });
    const service = new DevicesService({ findOneAndUpdate } as never);

    const result = await service.registerDevice(userId, {
      deviceId: 'dev-1',
      fcmToken: 'tok-1',
      platform: 'ios',
      deviceName: 'iPhone 16 Pro Max',
    });

    expect(findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(result).toEqual(savedDoc);
  });

  it('returns deduplicated active tokens for a user', async () => {
    const exec = vi.fn().mockResolvedValue([
      { fcmToken: 'tok-ios' },
      { fcmToken: 'tok-android' },
      { fcmToken: 'tok-ios' },
    ]);
    const lean = vi.fn().mockReturnValue({ exec });
    const select = vi.fn().mockReturnValue({ lean });
    const find = vi.fn().mockReturnValue({ select });
    const service = new DevicesService({ find } as never);

    const tokens = await service.getActiveTokensForUser(userId);
    expect(tokens).toEqual(['tok-ios', 'tok-android']);
  });

  it('deactivates stale invalid tokens', async () => {
    const exec = vi.fn().mockResolvedValue({ modifiedCount: 1 });
    const updateMany = vi.fn().mockReturnValue({ exec });
    const service = new DevicesService({ updateMany } as never);

    await service.deactivateTokens(['stale-tok']);
    expect(updateMany).toHaveBeenCalledWith(
      { fcmToken: { $in: ['stale-tok'] } },
      { $set: { isActive: false, fcmToken: '' } },
    );
  });
});
