import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3';
import { createReadStream, createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PresignRequestDto } from '../dto/presign.dto.js';
import crypto from 'crypto';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private s3Client: S3Client;
  private bucketName: string;
  private publicBaseUrl: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID', 'dummy_account');
    const accessKeyId = this.configService.get<string>('R2_ACCESS_KEY_ID', 'dummy_key');
    const secretAccessKey = this.configService.get<string>('R2_SECRET_ACCESS_KEY', 'dummy_secret');

    this.bucketName = this.configService.get<string>('R2_BUCKET_NAME', 'elearning-media');
    this.publicBaseUrl = this.configService.get<string>(
      'R2_PUBLIC_URL',
      'https://media.yourdomain.com',
    );

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    this.logger.log(`Initialized Cloudflare R2 client for bucket '${this.bucketName}'`);
  }

  async generatePresignedUploadUrl(
    userId: string,
    dto: PresignRequestDto,
  ): Promise<{ uploadUrl: string; publicUrl: string; r2Key: string; expiresInSeconds: number }> {
    const extension = dto.fileName.includes('.')
      ? dto.fileName.substring(dto.fileName.lastIndexOf('.'))
      : '';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const cleanName = dto.fileName
      .replace(extension, '')
      .replace(/[^a-zA-Z0-9-_]/g, '_');

    // Structured storage key: e.g. "videos/user_123/1697460000000-a1b2c3d4-flutter_intro.mp4"
    const r2Key = `${dto.folder}/user_${userId}/${Date.now()}-${randomHex}-${cleanName}${extension}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: r2Key,
      ContentType: dto.contentType,
    });

    const expiresInSeconds = 900; // 15 minutes
    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: expiresInSeconds,
    });

    const publicUrl = `${this.publicBaseUrl.replace(/\/$/, '')}/${r2Key}`;

    return {
      uploadUrl,
      publicUrl,
      r2Key,
      expiresInSeconds,
    };
  }

  async deleteObject(r2Key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: r2Key,
      });
      await this.s3Client.send(command);
    } catch (err: any) {
      this.logger.warn(`Failed to delete R2 object '${r2Key}': ${err.message}`);
    }
  }

  /** Public URL for an object key (inverse of [keyFromPublicUrl]). */
  publicUrlFor(r2Key: string): string {
    return `${this.publicBaseUrl.replace(/\/+$/, '')}/${r2Key.replace(/^\/+/, '')}`;
  }

  /** Object key when [url] points into this bucket's public URL, else `null`. */
  keyFromPublicUrl(url: string): string | null {
    const base = `${this.publicBaseUrl.replace(/\/+$/, '')}/`;
    if (!url.startsWith(base)) return null;
    const key = decodeURIComponent(url.slice(base.length).split('?')[0]);
    return key || null;
  }

  /**
   * Downloads [url] to [destPath]: straight from R2 when it is one of our
   * objects (works for private buckets too), otherwise over HTTP.
   */
  async downloadToFile(url: string, destPath: string): Promise<void> {
    const key = this.keyFromPublicUrl(url);
    if (key) {
      const res = await this.s3Client.send(
        new GetObjectCommand({ Bucket: this.bucketName, Key: key }),
      );
      if (!res.Body) throw new Error(`R2 object '${key}' has no body`);
      await pipeline(res.Body as Readable, createWriteStream(destPath));
      return;
    }
    const res = await fetch(url);
    if (!res.ok || !res.body) {
      throw new Error(`Download failed (${res.status}) for ${url}`);
    }
    await pipeline(Readable.fromWeb(res.body as any), createWriteStream(destPath));
  }

  /** Uploads a local file; immutable caching by default (keys are versioned). */
  async uploadFile(
    r2Key: string,
    filePath: string,
    contentType: string,
    cacheControl = 'public, max-age=31536000, immutable',
  ): Promise<string> {
    const { size } = await stat(filePath);
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: r2Key,
        Body: createReadStream(filePath),
        ContentLength: size,
        ContentType: contentType,
        CacheControl: cacheControl,
      }),
    );
    return this.publicUrlFor(r2Key);
  }

  /** Direct "sub-folders" of [prefix] (which must end with `/`). */
  async listSubPrefixes(prefix: string): Promise<string[]> {
    const result: string[] = [];
    let token: string | undefined;
    do {
      const res = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
          Delimiter: '/',
          ContinuationToken: token,
        }),
      );
      for (const p of res.CommonPrefixes ?? []) if (p.Prefix) result.push(p.Prefix);
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
    return result;
  }

  /** Deletes every object under [prefix] (must end with `/`); returns the count. */
  async deletePrefix(prefix: string): Promise<number> {
    if (!prefix.endsWith('/') || prefix.split('/').filter(Boolean).length < 2) {
      throw new Error(`Refusing to delete suspiciously broad prefix '${prefix}'`);
    }
    let deleted = 0;
    let token: string | undefined;
    do {
      const res = await this.s3Client.send(
        new ListObjectsV2Command({ Bucket: this.bucketName, Prefix: prefix, ContinuationToken: token }),
      );
      const keys = (res.Contents ?? []).map((o) => o.Key).filter((k): k is string => !!k);
      for (let i = 0; i < keys.length; i += 1000) {
        const batch = keys.slice(i, i + 1000);
        await this.s3Client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucketName,
            Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
          }),
        );
        deleted += batch.length;
      }
      token = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (token);
    return deleted;
  }
}
