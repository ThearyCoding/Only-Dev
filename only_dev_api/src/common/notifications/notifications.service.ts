import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

export interface PushNotificationPayload {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface MulticastPushResult {
  successCount: number;
  invalidTokens: string[];
}

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private initialized = false;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    if (getApps().length > 0) {
      this.initialized = true;
      return;
    }

    const serviceAccountJson = this.configService.get<string>(
      'FIREBASE_SERVICE_ACCOUNT_JSON',
    );
    const credentialsPath = this.configService.get<string>(
      'GOOGLE_APPLICATION_CREDENTIALS',
    );

    try {
      if (serviceAccountJson && serviceAccountJson.trim().startsWith('{')) {
        const parsed = JSON.parse(serviceAccountJson) as ServiceAccount;
        initializeApp({
          credential: cert(parsed),
        });
        this.initialized = true;
        this.logger.log('Firebase Admin Messaging initialized from JSON env.');
      } else if (credentialsPath && credentialsPath.trim().length > 0) {
        initializeApp({
          credential: applicationDefault(),
        });
        this.initialized = true;
        this.logger.log(
          'Firebase Admin Messaging initialized from application default credentials.',
        );
      } else {
        this.logger.warn(
          'Firebase Admin credentials not configured (FIREBASE_SERVICE_ACCOUNT_JSON / GOOGLE_APPLICATION_CREDENTIALS). Push notifications are disabled.',
        );
      }
    } catch (error) {
      this.logger.warn(
        `Failed to initialize Firebase Admin SDK: ${(error as Error).message}`,
      );
    }
  }

  async sendPushToTokens(
    payload: PushNotificationPayload,
  ): Promise<MulticastPushResult> {
    const uniqueTokens = Array.from(
      new Set(
        (payload.tokens ?? [])
          .map((t) => t.trim())
          .filter((t) => t.length > 0),
      ),
    );

    if (!this.initialized || uniqueTokens.length === 0) {
      return { successCount: 0, invalidTokens: [] };
    }

    try {
      const response = await getMessaging().sendEachForMulticast({
        tokens: uniqueTokens,
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: {
          title: payload.title,
          body: payload.body,
          ...(payload.data ?? {}),
        },
      });

      const invalidTokens: string[] = [];
      response.responses.forEach((res, idx) => {
        const code = res.error?.code;
        if (
          !res.success &&
          (code === 'messaging/registration-token-not-registered' ||
            code === 'messaging/invalid-registration-token')
        ) {
          invalidTokens.push(uniqueTokens[idx]);
        }
      });

      return {
        successCount: response.successCount,
        invalidTokens,
      };
    } catch (error) {
      this.logger.warn(
        `FCM multicast delivery failed: ${(error as Error).message}`,
      );
      return { successCount: 0, invalidTokens: [] };
    }
  }
}
