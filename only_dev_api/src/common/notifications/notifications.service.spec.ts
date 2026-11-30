import { describe, it, expect, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  it('returns 0 successCount gracefully when Firebase Admin is not configured', async () => {
    const configService = {
      get: vi.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    const service = new NotificationsService(configService);
    service.onModuleInit();

    const result = await service.sendPushToTokens({
      tokens: ['token-device-1', 'token-device-2'],
      title: 'Test',
      body: 'Hello',
    });

    expect(result.successCount).toBe(0);
    expect(result.invalidTokens).toEqual([]);
  });

  it('returns 0 successCount when token list is empty or whitespace', async () => {
    const configService = {
      get: vi.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    const service = new NotificationsService(configService);
    const result = await service.sendPushToTokens({
      tokens: ['', '   '],
      title: 'Test',
      body: 'Hello',
    });

    expect(result.successCount).toBe(0);
    expect(result.invalidTokens).toEqual([]);
  });
});
